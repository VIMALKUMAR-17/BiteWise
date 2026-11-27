# BiteWise – Nutrition & Fitness Tracking Backend

A RESTful backend application built using Python, Django, and Django REST Framework. BiteWise helps users manage nutrition, track meals, monitor fitness progress, and manage daily nutrition goals.

## Features

- **Authentication:** User registration, login, logout, and JWT authentication.
- **Profiles:** Manage user profile information.
- **Food Management:** Browse, search, filter, and retrieve food information.
- **Nutrition Calculator:** Calculate calories, protein, carbohydrates, fat, and fiber based on food quantity.
- **Meal Tracking:** Create, retrieve, and manage meals and food entries.
- **Tracking:** Record and monitor health and fitness data.
- **Analytics:** Access nutrition summaries, statistics, and progress information.
- **Assistant:** Nutrition assistance functionality.

## Technology Stack

- Python
- Django
- Django REST Framework
- JWT Authentication
- Database configured through environment variables
- PowerShell for API testing

## Project Structure

```text
backend/
├── accounts/
├── analytics/
├── assistant/
├── config/
├── foods/
├── meals/
├── profiles/
├── tracking/
├── .env.example
├── .gitignore
├── manage.py
├── requirements.txt
└── README.md
```

## Installation

### 1. Clone the repository

```bash
git clone https://github.com/VIMALKUMAR-17/BiteWise.git
cd BiteWise/backend
```

### 2. Create a virtual environment

```bash
python -m venv venv
```

### 3. Activate the environment

Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

### 4. Install dependencies

```bash
pip install -r requirements.txt
```

### 5. Configure environment variables

Copy `.env.example` to `.env` and configure your own local environment values.

Never commit your actual `.env` file, passwords, API keys, or secret credentials.

### 6. Run database migrations

```bash
python manage.py migrate
```

### 7. Start the development server

```bash
python manage.py runserver
```

**Development server:** http://127.0.0.1:8000/

## API Testing

API testing is performed using PowerShell and HTTP requests.

Testing coverage includes:

- Authentication and authorization
- CRUD operations
- Food search and category filtering
- Pagination
- Nutrition calculations
- Request validation
- Invalid input handling
- Boundary value testing
- Error handling

## Example API Requests

### Get foods

```http
GET /api/foods/
```

### Search foods

```http
GET /api/foods/?q=chicken
```

### Filter foods

```http
GET /api/foods/?category=fruits
```

### Calculate nutrition

```http
POST /api/foods/1/nutrition/
Content-Type: application/json
```

Request body:

```json
{
  "quantity_g": 150
}
```

## Project Status

Backend development and comprehensive API testing are in progress.

## Author

**Vimal Kumar**

- GitHub: https://github.com/VIMALKUMAR-17
- LinkedIn: https://www.linkedin.com/in/vimal-kumar-596346418/
