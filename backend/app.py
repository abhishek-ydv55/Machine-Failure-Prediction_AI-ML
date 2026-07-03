# pyrefly: ignore [missing-import]
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File
# pyrefly: ignore [missing-import]
from fastapi.middleware.cors import CORSMiddleware
# pyrefly: ignore [missing-import]
from sqlalchemy.orm import Session
# pyrefly: ignore [missing-import]
from pydantic import BaseModel
from typing import Optional
import joblib
import pandas as pd
import io
# pyrefly: ignore [missing-import]
import shap
import datetime

import models
from database import engine, get_db, SessionLocal

# Create the database tables
models.Base.metadata.create_all(bind=engine)

# Seed database with default machines if empty
db = SessionLocal()
try:
    if db.query(models.Machine).count() == 0:
        seed_machines = [
            models.Machine(id="CNC-01", type="Milling", status="Online", temperature=45.0, risk="Low"),
            models.Machine(id="CNC-02", type="Lathe", status="Online", temperature=58.0, risk="Medium"),
            models.Machine(id="CNC-03", type="Milling", status="Offline", temperature=22.0, risk="None"),
            models.Machine(id="CNC-04", type="Drilling", status="Warning", temperature=75.0, risk="High"),
            models.Machine(id="CNC-05", type="Lathe", status="Online", temperature=48.0, risk="Low"),
        ]
        db.add_all(seed_machines)
        db.commit()
finally:
    db.close()

app = FastAPI(title="AI Equipment Failure Prediction API")

# Add CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the trained model safely
try:
    model = joblib.load("model.pkl")
except Exception as e:
    print("Warning: model.pkl not found. Please run train_model.py first.")
    model = None

# --- Pydantic schemas ---

class MachineCreate(BaseModel):
    id: str
    type: str
    status: str = "Online"
    temperature: float = 25.0
    risk: str = "Low"

class MachineUpdate(BaseModel):
    status: Optional[str] = None
    temperature: Optional[float] = None
    risk: Optional[str] = None

class MachineOut(BaseModel):
    id: str
    type: str
    status: str
    temperature: float
    risk: str

    class Config:
        from_attributes = True

class PredictionInput(BaseModel):
    air_temperature: float
    process_temperature: float
    rotational_speed: float
    torque: float
    tool_wear: float
    machine_id: Optional[str] = None

class PredictionOutput(BaseModel):
    prediction: str
    confidence: float
    maintenance_priority: str
    shap_values: dict

class PredictionHistoryOut(BaseModel):
    id: int
    timestamp: datetime.datetime
    machine_id: Optional[str]
    air_temperature: float
    process_temperature: float
    rotational_speed: float
    torque: float
    tool_wear: float
    prediction: str
    confidence: float
    maintenance_priority: str

    class Config:
        from_attributes = True

def get_maintenance_priority(prediction: str, confidence: float) -> str:
    if prediction == "Healthy":
        return "Low"
    elif confidence > 0.8:
        return "High"
    else:
        return "Medium"

def risk_from_priority(priority: str) -> str:
    mapping = {"Low": "Low", "Medium": "Medium", "High": "High"}
    return mapping.get(priority, "Low")

# =====================
# MACHINE ENDPOINTS
# =====================

@app.get("/machines", response_model=list[MachineOut])
def list_machines(db: Session = Depends(get_db)):
    return db.query(models.Machine).all()

@app.post("/machines", response_model=MachineOut, status_code=201)
def create_machine(data: MachineCreate, db: Session = Depends(get_db)):
    existing = db.query(models.Machine).filter(models.Machine.id == data.id).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Machine '{data.id}' already exists.")
    machine = models.Machine(
        id=data.id,
        type=data.type,
        status=data.status,
        temperature=data.temperature,
        risk=data.risk,
    )
    db.add(machine)
    db.commit()
    db.refresh(machine)
    return machine

@app.patch("/machines/{machine_id}", response_model=MachineOut)
def update_machine(machine_id: str, data: MachineUpdate, db: Session = Depends(get_db)):
    machine = db.query(models.Machine).filter(models.Machine.id == machine_id).first()
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found.")
    if data.status is not None:
        machine.status = data.status
    if data.temperature is not None:
        machine.temperature = data.temperature
    if data.risk is not None:
        machine.risk = data.risk
    db.commit()
    db.refresh(machine)
    return machine

@app.delete("/machines/{machine_id}")
def delete_machine(machine_id: str, db: Session = Depends(get_db)):
    machine = db.query(models.Machine).filter(models.Machine.id == machine_id).first()
    if not machine:
        raise HTTPException(status_code=404, detail="Machine not found.")
    db.delete(machine)
    db.commit()
    return {"message": "Machine deleted."}

# =====================
# PREDICTION ENDPOINTS
# =====================

@app.post("/predict", response_model=PredictionOutput)
def predict_single(data: PredictionInput, db: Session = Depends(get_db)):
    if model is None:
        raise HTTPException(status_code=500, detail="Model is not loaded.")
        
    features = [
        data.air_temperature, 
        data.process_temperature, 
        data.rotational_speed, 
        data.torque, 
        data.tool_wear
    ]
    
    feature_names = [
        'Air temperature [K]', 
        'Process temperature [K]', 
        'Rotational speed [rpm]', 
        'Torque [Nm]', 
        'Tool wear [min]'
    ]
    df = pd.DataFrame([features], columns=feature_names)
    
    prob = model.predict_proba(df)[0]
    pred_class = model.predict(df)[0]
    
    prediction_label = "Failure" if pred_class == 1 else "Healthy"
    confidence = float(prob[1] if pred_class == 1 else prob[0])
    priority = get_maintenance_priority(prediction_label, confidence)
    
    # Calculate SHAP values
    shap_dict = {}
    try:
        classifier = model.named_steps['xgb'] if 'xgb' in model.named_steps else model.named_steps['rf']
        scaler = model.named_steps['scaler']
        scaled_features = scaler.transform(df)
        explainer = shap.TreeExplainer(classifier)
        shap_vals = explainer.shap_values(scaled_features)
        if isinstance(shap_vals, list):
            class_idx = 1 if pred_class == 1 else 0
            vals = shap_vals[class_idx][0]
        else:
            vals = shap_vals[0]
        shap_dict = {name: float(val) for name, val in zip(feature_names, vals)}
    except Exception as e:
        print(f"SHAP Error: {e}")

    # Save prediction to DB
    db_history = models.PredictionHistory(
        machine_id=data.machine_id,
        air_temperature=data.air_temperature,
        process_temperature=data.process_temperature,
        rotational_speed=data.rotational_speed,
        torque=data.torque,
        tool_wear=data.tool_wear,
        prediction=prediction_label,
        confidence=confidence,
        maintenance_priority=priority
    )
    db.add(db_history)
    db.commit()

    # Auto-update the machine's risk and status based on prediction
    if data.machine_id:
        machine = db.query(models.Machine).filter(models.Machine.id == data.machine_id).first()
        if machine:
            machine.risk = risk_from_priority(priority)
            if prediction_label == "Failure" and machine.status == "Online":
                machine.status = "Warning"
            machine.temperature = round(data.process_temperature - 273.15, 1)
            db.commit()
    
    return {
        "prediction": prediction_label,
        "confidence": confidence,
        "maintenance_priority": priority,
        "shap_values": shap_dict
    }

@app.post("/batch_predict")
async def batch_predict(file: UploadFile = File(...)):
    if model is None:
        raise HTTPException(status_code=500, detail="Model is not loaded.")
    if not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported.")
    contents = await file.read()
    df = pd.read_csv(io.StringIO(contents.decode('utf-8')))
    expected_cols = [
        'Air temperature [K]', 
        'Process temperature [K]', 
        'Rotational speed [rpm]', 
        'Torque [Nm]', 
        'Tool wear [min]'
    ]
    for col in expected_cols:
        if col not in df.columns:
            raise HTTPException(status_code=400, detail=f"Missing column: {col}")
    preds = model.predict(df[expected_cols])
    probs = model.predict_proba(df[expected_cols])
    results = []
    for i, (pred, prob) in enumerate(zip(preds, probs)):
        label = "Failure" if pred == 1 else "Healthy"
        conf = float(prob[1] if pred == 1 else prob[0])
        results.append({"index": i, "prediction": label, "confidence": conf})
    return {"results": results}

@app.get("/history", response_model=list[PredictionHistoryOut])
def get_history(db: Session = Depends(get_db)):
    records = db.query(models.PredictionHistory).order_by(models.PredictionHistory.id.desc()).all()
    return records

@app.delete("/history/{id}")
def delete_history(id: int, db: Session = Depends(get_db)):
    record = db.query(models.PredictionHistory).filter(models.PredictionHistory.id == id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    return {"message": "Record deleted successfully"}
