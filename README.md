# Restaurante Cuchara Rebelde — Grupo 4

Proyecto integrador Full-Stack de la ficha 3409609. Caso asignado: Restaurante “Sabor Criollo”.

## Arquitectura

- **Frontend:** HTML, CSS y JavaScript estáticos en `Frontend/`, para publicar en Vercel.
- **Backend:** API REST con FastAPI en `backend/`, conectada a MongoDB Atlas mediante Motor.
- **Colecciones Atlas:** `platos_menu` (catálogo) y `pedidos_mesa` (operaciones).
- **API aliada:** Panadería Artesanal “Trigo de Oro” (Grupo 14), endpoint de entregas.

## URLs de despliegue

- GitHub: pendiente de agregar la URL del repositorio.
- Vercel: pendiente de agregar la URL del sitio.
- Render propio: https://proyecto-fullstack-sara-tatiana-4.onrender.com
- Render aliado (Grupo 14): pendiente de solicitar al equipo.
- Documentación de la API: https://proyecto-fullstack-sara-tatiana-4.onrender.com/docs

## Despliegue

Vercel publica el frontend estático y no actualiza la API. El backend debe desplegarse por separado en Render desde la misma rama del repositorio:

- **Root Directory:** `backend`
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Variables de entorno:** `MONGODB_URL` y `DATABASE_NAME`

Después del despliegue, comprueba que `https://proyecto-fullstack-sara-tatiana-4.onrender.com/openapi.json` incluya `/estadisticas` y `/pedidos_mesa`. Esos endpoints son necesarios para las estadísticas y el registro de pedidos de mesa.

## Ejecución local

1. Instalar Python y las dependencias desde la raíz del proyecto:

   ```powershell
   pip install -r backend/requirements.txt
   ```

2. Configurar `MONGODB_URL` y `DATABASE_NAME` como variables de entorno. Para desarrollo local se puede crear `backend/.env`:

   ```env
   MONGODB_URL=mongodb+srv://<usuario>:<clave>@<cluster>/
   DATABASE_NAME=restaurante_db
   ```

   No subir el archivo `.env` al repositorio.

3. Iniciar el backend desde `backend/`:

   ```powershell
   uvicorn main:app --reload
   ```

   La API local queda en `http://127.0.0.1:8000` y Swagger en `http://127.0.0.1:8000/docs`.

4. Abrir `Frontend/index.html` en un navegador o publicar la carpeta `Frontend/` como sitio estático. Para probar el menú contra el backend local, abrir `Frontend/menu.html?api=http://127.0.0.1:8000`.

## Endpoints principales

- `GET /platos_menu`, `POST /platos_menu`
- `GET /platos_menu/{id}`, `PUT /platos_menu/{id}`, `DELETE /platos_menu/{id}`
- `GET /pedidos_mesa`, `POST /pedidos_mesa`
- `GET /estadisticas`

## Nota de acceso

El modo de gestión usa una clave en JavaScript para controlar la interfaz, conforme a la guía del laboratorio. No es autenticación segura del backend; no usar para proteger información o servicios reales.
