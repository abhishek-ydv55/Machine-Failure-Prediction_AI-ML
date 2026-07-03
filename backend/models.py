# pyrefly: ignore [missing-import]
from sqlalchemy import Column, Integer, Float, String, DateTime
from database import Base
import datetime

class Machine(Base):
    __tablename__ = "machines"

    id = Column(String, primary_key=True, index=True)
    type = Column(String)
    status = Column(String, default="Online")   # "Online", "Offline", "Warning"
    temperature = Column(Float, default=25.0)   # in Celsius
    risk = Column(String, default="Low")        # "None", "Low", "Medium", "High"

class PredictionHistory(Base):
    __tablename__ = "prediction_history"

    id = Column(Integer, primary_key=True, index=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    machine_id = Column(String, nullable=True)  # which machine this prediction is for

    # Input Features
    air_temperature = Column(Float)
    process_temperature = Column(Float)
    rotational_speed = Column(Float)
    torque = Column(Float)
    tool_wear = Column(Float)
    
    # Prediction Results
    prediction = Column(String) # "Healthy" or "Failure"
    confidence = Column(Float)  # Probability score
    maintenance_priority = Column(String) # "Low", "Medium", or "High"
