FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

# Copiar todo el sistema de la farmacia (sin bases de datos viejas del repositorio)
COPY . /app

# Garantizar que ninguna base de datos vieja (.db) o respaldo residual en GitHub entre al despliegue
RUN rm -rf /app/data/* /app/respaldos/* && mkdir -p /app/data/tenants /app/respaldos

# Exponer el puerto del servidor
EXPOSE 8080

# Comando de inicio del servidor omnicanal
CMD ["python", "backend/server.py"]
