import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from xgboost import XGBClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, classification_report
import joblib

def train_fraud_model(dataset_path):
    print(f"Loading dataset from {dataset_path}...")
    # Load the CSV file
    df = pd.read_csv(dataset_path)

    # Assuming the dataset has a 'Class' column where 1 is Fraud and 0 is Normal
    # and dropping the target column to get features (X)
    X = df.drop('Class', axis=1)
    y = df['Class']

    print("Splitting data into training and testing sets...")
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    # Calculate imbalance ratio for XGBoost (crucial for fraud datasets)
    neg_class_count = (y_train == 0).sum()
    pos_class_count = (y_train == 1).sum()
    scale_weight = neg_class_count / pos_class_count if pos_class_count > 0 else 1

    # Define the three models in a dictionary
    models = {
        "Logistic_Regression": LogisticRegression(max_iter=1000, class_weight='balanced', random_state=42),
        "Random_Forest": RandomForestClassifier(n_estimators=100, class_weight='balanced', random_state=42),
        "XGBoost": XGBClassifier(scale_pos_weight=scale_weight, random_state=42, eval_metric='logloss')
    }

    print("\nStarting Model Training & Evaluation...\n")

    # Loop through and train each model
    for model_name, model in models.items():
        display_name = model_name.replace('_', ' ')
        print(f"======================================================")
        print(f"Training {display_name}...")
        model.fit(X_train, y_train)

        print(f"Evaluating {display_name}...")
        y_pred = model.predict(X_test)
        
        # Calculate metrics
        accuracy = accuracy_score(y_test, y_pred)
        precision = precision_score(y_test, y_pred)
        recall = recall_score(y_test, y_pred) # Recall is very important for catching fraud

        print(f"\n--- {display_name} Results ---")
        print(f"Accuracy:  {accuracy * 100:.2f}%")
        print(f"Precision: {precision * 100:.2f}% (When it says fraud, how often is it right?)")
        print(f"Recall:    {recall * 100:.2f}% (Out of all real fraud, how much did it catch?)")
        print("\nDetailed Report:\n", classification_report(y_test, y_pred))

        # Save the trained model so it can be used on the live website
        model_filename = f"{model_name.lower()}_model.pkl"
        joblib.dump(model, model_filename)
        print(f"\nModel successfully saved as {model_filename}\n")

# Example Usage:
if __name__ == "__main__":
    # Replace 'creditcard.csv' with your actual dataset file name if it's different
    train_fraud_model("creditcard.csv")