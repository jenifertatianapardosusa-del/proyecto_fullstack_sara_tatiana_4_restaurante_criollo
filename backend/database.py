from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv
from decouple import config

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
DATABASE_NAME = os.getenv("DATABASE_NAME", "restaurante_db")

client = AsyncIOMotorClient(MONGODB_URL)

database = client[DATABASE_NAME]
coleccion_platos_menu = database["platos_menu"]
coleccion_pedidos_mesa = database["pedidos_mesa"]

async def verificar_conexion():
    try:
        await client.admin.command('ping')
        print(f"Conexión exitosa a MongoDB - Base de Datos: '{DATABASE_NAME}'")
    except Exception as e:
        print(f"Error de conexión a MongoDB: {e}")
