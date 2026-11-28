from motor.motor_asyncio import AsyncIOMotorClient
from decouple import config
import certifi

MONGODB_URL = config("MONGODB_URL", default="mongodb://localhost:27017")
DATABASE_NAME = config("DATABASE_NAME", default="restaurante_db")

# Si usa Atlas (mongodb+srv), usa certifi para evitar errores SSL en Render
if "mongodb+srv" in MONGODB_URL:
    client = AsyncIOMotorClient(MONGODB_URL, tlsCAFile=certifi.where())
else:
    client = AsyncIOMotorClient(MONGODB_URL)

database = client[DATABASE_NAME]
coleccion_platos_menu = database["platos_menu"]

async def verificar_conexion():
    try:
        await client.admin.command('ping')
        print(f"Conexión exitosa a MongoDB - Base de Datos: '{DATABASE_NAME}'")
    except Exception as e:
        print(f"Error de conexión a MongoDB: {e}")
