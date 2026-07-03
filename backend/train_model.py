import pandas as pd
import numpy as np
import urllib.request
import zipfile
import os
import joblib
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
# pyrefly: ignore [missing-import]
from xgboost import XGBClassifier
from sklearn.metrics import accuracy_score, classification_report
from sklearn.preprocessing import StandardScaler
from imblearn.pipeline import Pipeline
from imblearn.over_sampling import SMOTE
# Configuration
DATASET_URL = "https://archive.ics.uci.edu/static/public/601/ai4i+2020+predictive+maintenance+dataset.zip"
DATA_DIR = "data"
ZIP_PATH = os.path.join(DATA_DIR, "ai4i.zip")
CSV_PATH = os.path.join(DATA_DIR, "ai4i2020.csv")
MODEL_PATH = "model.pkl"

def download_data():
    """Downloads and extracts the dataset if not already present."""
    if not os.path.exists(DATA_DIR):
        os.makedirs(DATA_DIR)
        
    if not os.path.exists(CSV_PATH):
        print("Downloading dataset...")
        urllib.request.urlretrieve(DATASET_URL, ZIP_PATH)
        print("Extracting dataset...")
        with zipfile.ZipFile(ZIP_PATH, 'r') as zip_ref:
            zip_ref.extractall(DATA_DIR)
        print("Dataset ready.")
    else:
        print("Dataset already exists.")

def train_and_save_model():
    """Trains RF and XGBoost, selects the best, and saves it."""
    # Load dataset
    df = pd.read_csv(CSV_PATH)
    
    # Selected features based on requirements
    features = [
        'Air temperature [K]', 
        'Process temperature [K]', 
        'Rotational speed [rpm]', 
        'Torque [Nm]', 
        'Tool wear [min]'
    ]
    target = 'Machine failure'
    
    X = df[features]
    y = df[target]
    
    # Split the data
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    # We will build pipelines with standard scaling and SMOTE for class imbalance
    rf_pipeline = Pipeline([
        ('scaler', StandardScaler()),
        ('smote', SMOTE(random_state=42)),
        ('rf', RandomForestClassifier(n_estimators=100, random_state=42))
    ])
    
    xgb_pipeline = Pipeline([
        ('scaler', StandardScaler()),
        ('smote', SMOTE(random_state=42)),
        ('xgb', XGBClassifier(n_estimators=100, random_state=42, eval_metric='logloss'))
    ])
    
    print("Training Random Forest...")
    rf_pipeline.fit(X_train, y_train)
    rf_preds = rf_pipeline.predict(X_test)
    rf_acc = accuracy_score(y_test, rf_preds)
    print(f"Random Forest Accuracy: {rf_acc:.4f}")
    
    print("Training XGBoost...")
    xgb_pipeline.fit(X_train, y_train)
    xgb_preds = xgb_pipeline.predict(X_test)
    xgb_acc = accuracy_score(y_test, xgb_preds)
    print(f"XGBoost Accuracy: {xgb_acc:.4f}")
    
    # Compare and save the best model
    best_model = None
    if xgb_acc >= rf_acc:
        print("Selecting XGBoost as the best model.")
        best_model = xgb_pipeline
    else:
        print("Selecting Random Forest as the best model.")
        best_model = rf_pipeline
        
    print("Classification Report (Best Model):")
    print(classification_report(y_test, best_model.predict(X_test)))
    
    # Save the model
    joblib.dump(best_model, MODEL_PATH)
    print(f"Model saved to {MODEL_PATH}")

if __name__ == "__main__":
    download_data()
    train_and_save_model()
