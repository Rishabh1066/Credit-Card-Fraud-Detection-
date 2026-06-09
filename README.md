# FraudGuard - AI-Powered Credit Card Fraud Detection System

![Python](https://img.shields.io/badge/Python-3.9+-blue.svg)
![Flask](https://img.shields.io/badge/Flask-Backend-green.svg)
![Machine Learning](https://img.shields.io/badge/Machine%20Learning-XGBoost-orange.svg)

## Project Overview

FraudGuard is a full-stack Machine Learning web application designed to detect fraudulent credit card transactions in real time. The system combines an XGBoost fraud detection model, Flask REST API, SQLite database, and a modern dashboard for transaction monitoring.

## Features

- Secure User Registration & Login
- Real-Time Fraud Detection
- XGBoost, Random Forest, and Logistic Regression Models
- Interactive Dashboard with Charts
- Transaction History Management
- Fraud Alert Notifications
- SQLite Database Integration

## Tech Stack

### Frontend
- HTML5
- CSS3
- JavaScript
- Tailwind CSS
- Chart.js

### Backend
- Flask
- Flask-CORS
- Python

### Machine Learning
- XGBoost
- Random Forest
- Logistic Regression
- Scikit-Learn
- Pandas

### Database
- SQLite

## Project Structure

```

FraudGuard/
│
├── app.py
├── train_model.py
├── index.html
├── script.js
├── styles.css
├── fraudguard.db
├── xgboost_model.pkl
├── random_forest_model.pkl
├── logistic_regression_model.pkl
└── README.md

```

## Installation

```bash
git clone https://github.com/yourusername/FraudGuard.git
cd FraudGuard

pip install flask flask-cors pandas scikit-learn xgboost joblib werkzeug

python app.py
```

## Default Admin Login

Email: admin@university.edu

Password: password123

## Future Enhancements

- JWT Authentication
- Email Notifications
- SMS Fraud Alerts
- AWS Deployment
- Mobile App Support

## Author

Rishabh Kumar

B.Tech CSE, SRM Institute of Science and Technology

## License

MIT License
