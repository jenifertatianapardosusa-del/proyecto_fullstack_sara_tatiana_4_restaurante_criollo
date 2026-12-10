
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Annotated
from datetime import datetime
from urllib.parse import urlparse
from bson import ObjectId
from pydantic_core import core_schema
from pydantic import field_validator


# Validación del identificador de MongoDB
class _ObjectIdPydanticAnnotation:

    @classmethod
    def __get_pydantic_core_schema__(cls, source_type, handler):

        def validate(v):
            if isinstance(v, ObjectId):
                return str(v)

            if isinstance(v, str) and ObjectId.is_valid(v):
                return v

            raise ValueError("ID invalido de MongoDB (ObjectId)")

        return core_schema.json_or_python_schema(
            json_schema=core_schema.str_schema(),
            python_schema=core_schema.no_info_plain_validator_function(validate),
            serialization=core_schema.to_string_ser_schema(),
        )


PyObjectId = Annotated[str, _ObjectIdPydanticAnnotation]


# Modelo base: información de los platos
class PlatoBase(BaseModel):

    nombre_plato: str = Field(
        ...,
        min_length=2,
        max_length=150,
        description="Titulo descriptivo del plato"
    )

    categoria: list[str] = Field(
        default_factory=list,
        max_length=50,
        description="Categorias correspondientes al plato"
    )

    precio: int = Field(
        gt=0,
        description="Precio unitario del plato"
    )

    disponible_hoy: bool = Field(
        default=False,
        description="Estado de disponibilidad del plato"
    )

    imagen_url: str = Field(
        ...,
        min_length=1,
        description="URL pública HTTPS de la imagen del plato"
    )

# Modelo para crear platos
class PlatoCreate(PlatoBase):
    @field_validator("imagen_url")
    @classmethod
    def validar_imagen_url(cls, value: str) -> str:
        parsed_url = urlparse(value)
        if parsed_url.scheme != "https" or not parsed_url.netloc:
            raise ValueError("La imagen debe ser una URL pública válida con HTTPS")
        return value


# Modelo para consultar platos
class Plato(PlatoBase):

    id: PyObjectId = Field(
        alias="_id",
        description="Identificador único de MongoDB"
    )

    imagen_url: Optional[str] = Field(
        default=None,
        description="URL o ruta de la imagen del plato"
    )

    fecha_creacion: datetime

    model_config = ConfigDict(
        populate_by_name=True,
        arbitrary_types_allowed=True
    )


# Modelo para actualizar platos
class PlatoUpdate(BaseModel):

    nombre_plato: Optional[str] = Field(
        default=None,
        min_length=2,
        max_length=150
    )

    categoria: Optional[list[str]] = None

    precio: Optional[int] = Field(
        default=None,
        gt=0
    )

    disponible_hoy: Optional[bool] = None

    imagen_url: Optional[str] = None

    @field_validator("imagen_url")
    @classmethod
    def validar_imagen_url(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            raise ValueError("La imagen debe ser una URL pública válida con HTTPS")
        parsed_url = urlparse(value)
        if parsed_url.scheme != "https" or not parsed_url.netloc:
            raise ValueError("La imagen debe ser una URL pública válida con HTTPS")
        return value


class PedidoMesaBase(BaseModel):
    plato_id: PyObjectId = Field(..., description="Identificador del plato del menú")
    numero_mesa: int = Field(..., gt=0, description="Número de mesa")
    cantidad: int = Field(..., gt=0, description="Cantidad de platos pedidos")
    total: int = Field(..., gt=0, description="Total del pedido en pesos")


class PedidoMesaCreate(BaseModel):
    plato_id: PyObjectId = Field(..., description="Identificador del plato del menú")
    numero_mesa: int = Field(..., gt=0, description="Número de mesa")
    cantidad: int = Field(..., gt=0, description="Cantidad de platos pedidos")


class PedidoMesa(PedidoMesaBase):
    id: PyObjectId = Field(alias="_id")
    fecha_creacion: datetime

    model_config = ConfigDict(
        populate_by_name=True,
        arbitrary_types_allowed=True
    )
