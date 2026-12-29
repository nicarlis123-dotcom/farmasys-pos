FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

# Copiar todo el sistema de la farmacia
COPY . /app

RUN mkdir -p /app/data /app/respaldos

# Exponer el puerto del servidor
EXPOSE 8080

# Comando de inicio del servidor omnicanal
CMD ["python", "backend/server.py"]
