from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from passlib.context import CryptContext


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer()
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days


# Currency conversion rates (SEK as base)
CURRENCY_RATES = {
    "SEK": 1.0,
    "USD": 0.096,
    "EUR": 0.089,
    "GBP": 0.076,
    "PLN": 0.39,
    "CHF": 0.084
}

# Default Categories
DEFAULT_EXPENSE_CATEGORIES = [
    "Housing", "Utilities", "Groceries", "Transportation", "Healthcare",
    "Insurance", "Entertainment", "Dining Out", "Clothing", "Personal Care",
    "Education", "Childcare", "Pet Care", "Travel", "Other"
]

DEFAULT_INCOME_CATEGORIES = [
    "Salary", "Freelance", "Investment", "Business", "Gift", "Other"
]

DEFAULT_SAVINGS_CATEGORIES = [
    "Emergency Fund", "Retirement", "Investment", "Goals", "Other"
]


# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Could not validate credentials"
            )
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found"
            )
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired"
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials"
        )


# Models
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    name: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    name: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    type: str  # "expense", "income", "savings"
    is_default: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CategoryCreate(BaseModel):
    name: str
    type: str


class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    amount: float
    currency: str = "SEK"
    category: str
    type: str  # "expense", "income", "savings"
    description: Optional[str] = None
    date: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class TransactionCreate(BaseModel):
    amount: float
    currency: str = "SEK"
    category: str
    type: str
    description: Optional[str] = None
    date: datetime


class TransactionUpdate(BaseModel):
    amount: Optional[float] = None
    currency: Optional[str] = None
    category: Optional[str] = None
    type: Optional[str] = None
    description: Optional[str] = None
    date: Optional[datetime] = None


# Auth Routes
@api_router.post("/auth/register")
async def register(user_data: UserRegister):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create user
    user = User(
        email=user_data.email,
        name=user_data.name
    )
    
    user_dict = user.model_dump()
    user_dict['password'] = hash_password(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create default categories for the user
    categories_to_insert = []
    
    for cat_name in DEFAULT_EXPENSE_CATEGORIES:
        cat = Category(user_id=user.id, name=cat_name, type="expense", is_default=True)
        cat_dict = cat.model_dump()
        cat_dict['created_at'] = cat_dict['created_at'].isoformat()
        categories_to_insert.append(cat_dict)
    
    for cat_name in DEFAULT_INCOME_CATEGORIES:
        cat = Category(user_id=user.id, name=cat_name, type="income", is_default=True)
        cat_dict = cat.model_dump()
        cat_dict['created_at'] = cat_dict['created_at'].isoformat()
        categories_to_insert.append(cat_dict)
    
    for cat_name in DEFAULT_SAVINGS_CATEGORIES:
        cat = Category(user_id=user.id, name=cat_name, type="savings", is_default=True)
        cat_dict = cat.model_dump()
        cat_dict['created_at'] = cat_dict['created_at'].isoformat()
        categories_to_insert.append(cat_dict)
    
    await db.categories.insert_many(categories_to_insert)
    
    # Create access token
    access_token = create_access_token(
        data={"sub": user.id},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user.model_dump()
    }


@api_router.post("/auth/login")
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user['password']):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )
    
    # Create access token
    access_token = create_access_token(
        data={"sub": user['id']},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    
    # Remove password from response
    user.pop('password', None)
    user.pop('_id', None)
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user
    }


@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user


# Category Routes
@api_router.get("/categories", response_model=List[Category])
async def get_categories(
    type: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user['id']}
    if type:
        query['type'] = type
    
    categories = await db.categories.find(query, {"_id": 0}).to_list(1000)
    
    # Convert ISO strings back to datetime
    for cat in categories:
        if isinstance(cat['created_at'], str):
            cat['created_at'] = datetime.fromisoformat(cat['created_at'])
    
    return categories


@api_router.post("/categories", response_model=Category)
async def create_category(
    category_data: CategoryCreate,
    current_user: dict = Depends(get_current_user)
):
    category = Category(
        user_id=current_user['id'],
        name=category_data.name,
        type=category_data.type,
        is_default=False
    )
    
    category_dict = category.model_dump()
    category_dict['created_at'] = category_dict['created_at'].isoformat()
    
    await db.categories.insert_one(category_dict)
    
    return category


@api_router.delete("/categories/{category_id}")
async def delete_category(
    category_id: str,
    current_user: dict = Depends(get_current_user)
):
    category = await db.categories.find_one({"id": category_id, "user_id": current_user['id']})
    if not category:
        raise HTTPException(status_code=404, detail="Category not found")
    
    if category.get('is_default', False):
        raise HTTPException(status_code=400, detail="Cannot delete default category")
    
    await db.categories.delete_one({"id": category_id, "user_id": current_user['id']})
    
    return {"message": "Category deleted successfully"}


# Transaction Routes
@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(
    type: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user['id']}
    
    if type:
        query['type'] = type
    
    if start_date or end_date:
        query['date'] = {}
        if start_date:
            query['date']['$gte'] = start_date
        if end_date:
            query['date']['$lte'] = end_date
    
    transactions = await db.transactions.find(query, {"_id": 0}).sort("date", -1).to_list(10000)
    
    # Convert ISO strings back to datetime
    for trans in transactions:
        if isinstance(trans['created_at'], str):
            trans['created_at'] = datetime.fromisoformat(trans['created_at'])
        if isinstance(trans['date'], str):
            trans['date'] = datetime.fromisoformat(trans['date'])
    
    return transactions


@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(
    transaction_data: TransactionCreate,
    current_user: dict = Depends(get_current_user)
):
    transaction = Transaction(
        user_id=current_user['id'],
        amount=transaction_data.amount,
        currency=transaction_data.currency,
        category=transaction_data.category,
        type=transaction_data.type,
        description=transaction_data.description,
        date=transaction_data.date
    )
    
    transaction_dict = transaction.model_dump()
    transaction_dict['created_at'] = transaction_dict['created_at'].isoformat()
    transaction_dict['date'] = transaction_dict['date'].isoformat()
    
    await db.transactions.insert_one(transaction_dict)
    
    return transaction


@api_router.put("/transactions/{transaction_id}", response_model=Transaction)
async def update_transaction(
    transaction_id: str,
    transaction_data: TransactionUpdate,
    current_user: dict = Depends(get_current_user)
):
    transaction = await db.transactions.find_one(
        {"id": transaction_id, "user_id": current_user['id']}
    )
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    update_data = {k: v for k, v in transaction_data.model_dump().items() if v is not None}
    
    if update_data.get('date'):
        update_data['date'] = update_data['date'].isoformat()
    
    if update_data:
        await db.transactions.update_one(
            {"id": transaction_id, "user_id": current_user['id']},
            {"$set": update_data}
        )
    
    updated_transaction = await db.transactions.find_one(
        {"id": transaction_id, "user_id": current_user['id']},
        {"_id": 0}
    )
    
    # Convert ISO strings back to datetime
    if isinstance(updated_transaction['created_at'], str):
        updated_transaction['created_at'] = datetime.fromisoformat(updated_transaction['created_at'])
    if isinstance(updated_transaction['date'], str):
        updated_transaction['date'] = datetime.fromisoformat(updated_transaction['date'])
    
    return updated_transaction


@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(
    transaction_id: str,
    current_user: dict = Depends(get_current_user)
):
    result = await db.transactions.delete_one(
        {"id": transaction_id, "user_id": current_user['id']}
    )
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    return {"message": "Transaction deleted successfully"}


# Analytics Routes
@api_router.get("/analytics/summary")
async def get_analytics_summary(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    currency: str = "SEK",
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user['id']}
    
    if start_date or end_date:
        query['date'] = {}
        if start_date:
            query['date']['$gte'] = start_date
        if end_date:
            query['date']['$lte'] = end_date
    
    transactions = await db.transactions.find(query, {"_id": 0}).to_list(10000)
    
    # Convert amounts to selected currency
    total_income = 0
    total_expenses = 0
    total_savings = 0
    
    expense_by_category = {}
    income_by_category = {}
    savings_by_category = {}
    
    for trans in transactions:
        # Convert amount to selected currency
        amount_in_sek = trans['amount'] / CURRENCY_RATES[trans['currency']]
        amount_in_target = amount_in_sek * CURRENCY_RATES[currency]
        
        if trans['type'] == 'expense':
            total_expenses += amount_in_target
            expense_by_category[trans['category']] = expense_by_category.get(trans['category'], 0) + amount_in_target
        elif trans['type'] == 'income':
            total_income += amount_in_target
            income_by_category[trans['category']] = income_by_category.get(trans['category'], 0) + amount_in_target
        elif trans['type'] == 'savings':
            total_savings += amount_in_target
            savings_by_category[trans['category']] = savings_by_category.get(trans['category'], 0) + amount_in_target
    
    net_savings = total_income - total_expenses - total_savings
    savings_rate = (total_savings / total_income * 100) if total_income > 0 else 0
    
    return {
        "currency": currency,
        "total_income": round(total_income, 2),
        "total_expenses": round(total_expenses, 2),
        "total_savings": round(total_savings, 2),
        "net_savings": round(net_savings, 2),
        "savings_rate": round(savings_rate, 2),
        "expense_by_category": {k: round(v, 2) for k, v in expense_by_category.items()},
        "income_by_category": {k: round(v, 2) for k, v in income_by_category.items()},
        "savings_by_category": {k: round(v, 2) for k, v in savings_by_category.items()}
    }


@api_router.get("/analytics/trends")
async def get_analytics_trends(
    period: str = "monthly",  # daily, weekly, monthly
    currency: str = "SEK",
    current_user: dict = Depends(get_current_user)
):
    transactions = await db.transactions.find(
        {"user_id": current_user['id']},
        {"_id": 0}
    ).to_list(10000)
    
    # Group by period
    trends = {}
    
    for trans in transactions:
        # Convert amount to selected currency
        amount_in_sek = trans['amount'] / CURRENCY_RATES[trans['currency']]
        amount_in_target = amount_in_sek * CURRENCY_RATES[currency]
        
        # Parse date
        date_str = trans['date'] if isinstance(trans['date'], str) else trans['date'].isoformat()
        date_obj = datetime.fromisoformat(date_str.replace('Z', '+00:00'))
        
        # Group by period
        if period == "daily":
            key = date_obj.strftime("%Y-%m-%d")
        elif period == "weekly":
            key = date_obj.strftime("%Y-W%W")
        else:  # monthly
            key = date_obj.strftime("%Y-%m")
        
        if key not in trends:
            trends[key] = {"income": 0, "expenses": 0, "savings": 0}
        
        if trans['type'] == 'income':
            trends[key]['income'] += amount_in_target
        elif trans['type'] == 'expense':
            trends[key]['expenses'] += amount_in_target
        elif trans['type'] == 'savings':
            trends[key]['savings'] += amount_in_target
    
    # Sort by date and format
    sorted_trends = sorted(trends.items())
    
    return {
        "currency": currency,
        "period": period,
        "data": [
            {
                "period": k,
                "income": round(v['income'], 2),
                "expenses": round(v['expenses'], 2),
                "savings": round(v['savings'], 2)
            }
            for k, v in sorted_trends
        ]
    }


@api_router.get("/currency/convert")
async def convert_currency(
    amount: float,
    from_currency: str,
    to_currency: str
):
    if from_currency not in CURRENCY_RATES or to_currency not in CURRENCY_RATES:
        raise HTTPException(status_code=400, detail="Invalid currency code")
    
    # Convert to SEK first, then to target currency
    amount_in_sek = amount / CURRENCY_RATES[from_currency]
    converted_amount = amount_in_sek * CURRENCY_RATES[to_currency]
    
    return {
        "amount": amount,
        "from_currency": from_currency,
        "to_currency": to_currency,
        "converted_amount": round(converted_amount, 2)
    }


@api_router.get("/currency/rates")
async def get_currency_rates():
    return CURRENCY_RATES


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
