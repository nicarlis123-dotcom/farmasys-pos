FROM python:3.11-slim

WORKDIR /app

COPY SUBIR_A_GITHUB_REPOSITORIO/SUBIR_A_GITHUB_REPOSITORIO/requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

# Copiar la versión nueva completa (v=28 / v=20261228f) sin bases de datos viejas
COPY SUBIR_A_GITHUB_REPOSITORIO/SUBIR_A_GITHUB_REPOSITORIO /app

RUN rm -rf /app/data/*.db /app/data/tenants && mkdir -p /app/data /app/respaldos

EXPOSE 8080

CMD ["python", "backend/server.py"]
