# FarmaSys POS & App de Pacientes (Farmacia Davalsi)

Sistema omnicanal multi-farmacia construido en **Python 3.11+ estándar y SQLite** (sin dependencias externas obligatorias).

## Rutas principales
- `/sistema` — Terminal POS, Inventario FEFO, Cierre de Caja, Recetas, WhatsApp, Deudores, Reportes, Configuración y Respaldos `.zip`.
- `/app` — App web/móvil para pacientes (catálogo en tiempo real, principios activos, plan *Familia Davalsi*, historial de signos vitales y recetas por WhatsApp).
- `/delivery` — Portal de repartidores y seguimiento de pedidos.
- `/ping` — Health check para Render.

## Despliegue en Render
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `python backend/server.py`
- **Health Check Path:** `/ping`
- *(Opcional)* Configurar la variable de entorno `FARMASYS_DATA_DIR` apuntando a un Persistent Disk en Render para persistencia entre despliegues.

## Respaldo y Restauración
- Desde **Configuración → Respaldos** puedes descargar un **Respaldo Completo (`.zip`)** con toda la base maestra y todas las sucursales.
- En una instancia limpia de Render o una PC nueva, usa **`📤 Restaurar Respaldo Completo (.zip)`** en la pantalla de acceso de `/sistema`.

## Pruebas automatizadas
```bash
python -m unittest discover -s tests -p "test_*.py" -v
```
