# RepuestoPro — Sistema de Inventario y Ventas

Sistema web para la gestión de inventario, ventas y repuestos automotrices. El proyecto está compuesto por un backend API, un frontend web y una aplicación móvil.

## Modelo predictivo H4

La guía oficial es [H4_IMPLEMENTACION_MODELO_PREDICTIVO.md](docs/H4/H4_IMPLEMENTACION_MODELO_PREDICTIVO.md). La entrega local vigente utiliza el dataset sintético académico **4.0.0**, build `calendar-20261116-01`, con el modelo Random Forest `calendar-model-20261116-01` y la política `SCENARIO_NONNEGATIVE_1`. Las versiones anteriores se conservan. Las alternativas 4.1.x siguen siendo experimentales, sin sustituir al modelo oficial.

En `/panel/prediccion`, **Explorar ventas** muestra el historial publicado hasta octubre de 2026. **Predecir y comparar** utiliza agosto, septiembre y octubre para estimar noviembre de 2026, con cambios hipotéticos de precios, cantidades, cotización, costos, stock, pedidos y entregas. La cotización y los costos no implican por sí solos un efecto directo sobre ventas. La reposición es una estimación mensual, sin compras automáticas. El sistema se abstiene cuando las entradas no permiten una predicción válida.

La selección se realizó con TRAIN y VALIDATION. La evaluación TEST final está guardada y no debe repetirse para arrancar la demo. No existen ventas observadas de noviembre en esta entrega. El paso del tiempo no actualiza automáticamente el dataset ni el horizonte. La historia sintética no certifica resultados comerciales reales.

Para instalar las dependencias Python y comprobar los artefactos, consultar el [README técnico de demanda](ml/demand/README.md). El backend necesita acceso a ese runtime mediante `DEMAND_PYTHON` o el entorno local indicado allí. El contenedor ahora incorpora Node, Python 3.11, dependencias fijadas, código y artefactos predictivos. Se construye desde la raíz del repositorio con `docker build -f backend/Dockerfile -t repuestopro-h4:local .`. Las fuentes externas, secretos y temporales quedan fuera del contexto. La construcción y las pruebas locales no equivalen a desplegar en producción.

En Railway debe usarse la raíz del repositorio como contexto y `backend/Dockerfile` como Dockerfile. El proceso conserva la política existente de ejecutar `prisma migrate deploy` al arrancar normalmente. No ejecutar ese arranque contra una base sin autorizar el despliegue. Las pruebas del contenedor omiten ese comando y usan red deshabilitada. La aceptación conjunta de Erika y Ross quedó registrada en H4-J02B mediante la confirmación comunicada por Ross el 1 de diciembre de 2026. No equivale a un despliegue productivo.

Prueba local reproducible desde PowerShell, sin base de datos ni migraciones, después de construir la imagen:

```powershell
Get-Content -Raw backend/scripts/h4-container-smoke.cjs | docker run --rm -i --network none --read-only --tmpfs /app/ml/demand/tmp:uid=10001,gid=10001,mode=0700 --entrypoint node repuestopro-h4:local -
```

## Características

* **Gestión de productos:** CRUD de productos con información de marca, modelo, año, códigos y datos asociados.
* **Inventario por ubicación:** Control de stock distribuido entre almacenes y tiendas.
* **Ventas normales y mayoristas:** Registro de ventas con diferentes métodos de pago.
* **Pagos múltiples:** Soporte para efectivo, QR, transferencia y crédito.
* **Devoluciones:** Validación de cantidades y actualización del inventario.
* **Movimientos de inventario:** Transferencias entre ubicaciones con control de stock.
* **Solicitudes a almacén:** Flujo de solicitudes con estados e historial.
* **Costos y precios:** Registro de costos por producto y factura, con gestión de precios de venta.
* **Reportes:** Reportes de ventas, inventario, mensual y por proveedor con exportación a Excel y PDF.
* **Dashboard:** Estadísticas e indicadores visuales del sistema.
* **Reposición automática:** Proceso programado para generar solicitudes cuando el stock alcanza niveles definidos.
* **Búsqueda por imagen:** Identificación y búsqueda de productos mediante OCR con Tesseract.js.
* **Catálogo público:** Consulta de productos disponible sin iniciar sesión.
* **Aplicación móvil:** Acceso móvil a funciones de inventario, ventas y búsqueda por imagen.

## Roles del Sistema

| Rol            | Permisos principales                                                                 |
| -------------- | ------------------------------------------------------------------------------------ |
| **ADMIN**      | Acceso administrativo a productos, usuarios, reportes, configuración e importaciones |
| **TIENDA**     | Ventas, devoluciones, solicitudes y consulta de inventario                           |
| **INVENTARIO** | Movimientos, gestión de stock y solicitudes                                          |

## Stack Tecnológico

| Componente                  | Tecnología                           |
| --------------------------- | ------------------------------------ |
| Backend                     | Node.js, Express, TypeScript         |
| Frontend                    | React, Vite, TailwindCSS, TypeScript |
| Móvil                       | Expo, React Native                   |
| Base de datos               | PostgreSQL 16                        |
| ORM                         | Prisma ^5.19.0                       |
| Autenticación               | JWT, bcryptjs, jsonwebtoken          |
| Comunicación HTTP           | Axios                                |
| Estado global frontend      | Zustand                              |
| Reportes                    | jsPDF, html2canvas, xlsx             |
| OCR                         | Tesseract.js                         |
| Gráficos                    | Recharts                             |
| Tareas programadas          | node-cron                            |
| Deployment backend          | Railway                              |
| Deployment frontend         | Vercel                               |
| Base de datos en producción | Neon                                 |

## Estructura del Proyecto

```text
InventarioAutopartesII/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   ├── seed-data.ts
│   │   └── migrations/
│   └── src/
│       ├── config/
│       ├── shared/
│       │   ├── middlewares/
│       │   └── utils/
│       ├── modules/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── products/
│       │   ├── inventory/
│       │   ├── sales/
│       │   ├── wholesale/
│       │   ├── returns/
│       │   ├── movements/
│       │   ├── requests/
│       │   ├── costs/
│       │   ├── prices/
│       │   ├── reports/
│       │   ├── dashboard/
│       │   ├── permissions/
│       │   ├── notifications/
│       │   ├── customers/
│       │   ├── suppliers/
│       │   ├── locations/
│       │   └── public/
│       ├── jobs/
│       └── utils/
├── frontend/
│   └── src/
│       ├── pages/
│       ├── components/
│       ├── services/
│       ├── stores/
│       ├── types/
│       └── utils/
├── mobile/
│   └── src/
│       ├── screens/
│       ├── navigation/
│       └── services/
└── docker-compose.yml
```

## Requisitos Previos

* Node.js 20 o superior
* npm
* PostgreSQL 16 o Docker
* Entorno compatible con Expo para ejecutar la aplicación móvil

## Instalación

### 1. Clonar el repositorio

```bash
git clone https://github.com/Nano3559/InventarioAutopartesII.git
cd InventarioAutopartesII
```

### 2. Base de datos

#### Opción A — Docker

```bash
docker-compose up -d
```

#### Opción B — PostgreSQL local

Crear una base de datos PostgreSQL y configurar posteriormente la variable `DATABASE_URL` del backend.

### 3. Backend

```bash
cd backend
npm install
```

Crear el archivo de variables de entorno a partir del ejemplo disponible:

```bash
cp .env.example .env
```

Editar `.env` con la configuración correspondiente.

Luego ejecutar:

```bash
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
npm run dev
```

La API se ejecuta por defecto en:

```text
http://localhost:3000/api
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

El frontend de desarrollo utiliza normalmente:

```text
http://localhost:5173
```

### 5. Aplicación móvil

```bash
cd mobile
npm install
npm start
```

Para abrir en una plataforma específica:

```bash
npm run android
npm run ios
npm run web
```

## Variables de Entorno

Nunca se deben versionar archivos `.env` que contengan credenciales o secretos reales.

Los archivos `.env.example`, cuando estén disponibles, deben utilizarse únicamente como referencia de configuración.

### Backend

Archivo local:

```text
backend/.env
```

Variables principales:

| Variable       | Descripción                                         |
| -------------- | --------------------------------------------------- |
| `DATABASE_URL` | Cadena de conexión a PostgreSQL                     |
| `JWT_SECRET`   | Secreto utilizado para firmar tokens JWT            |
| `PORT`         | Puerto del servidor                                 |
| `FRONTEND_URL` | URL permitida para el frontend mediante CORS        |
| `MOBILE_URL`   | URL permitida para el cliente móvil, si corresponde |

Ejemplo de estructura:

```env
DATABASE_URL=postgresql://usuario:password@localhost:5432/inventario_db
JWT_SECRET=
PORT=3000
FRONTEND_URL=http://localhost:5173
MOBILE_URL=http://localhost:19006
```

### Frontend

El frontend utiliza variables de entorno de Vite.

| Variable       | Descripción                                   |
| -------------- | --------------------------------------------- |
| `VITE_API_URL` | URL base utilizada para conectarse al backend |

### Mobile

La aplicación móvil utiliza variables de entorno de Expo.

| Variable              | Descripción                                |
| --------------------- | ------------------------------------------ |
| `EXPO_PUBLIC_API_URL` | URL base utilizada por la aplicación móvil |

## Datos Iniciales

El proyecto dispone de un proceso de seed para cargar información inicial necesaria durante el desarrollo.

```bash
cd backend
npm run prisma:seed
```

La configuración del seed se encuentra en:

```text
backend/prisma/seed.ts
backend/prisma/seed-data.ts
```

## Scripts

### Backend

| Comando                | Descripción                        |
| ---------------------- | ---------------------------------- |
| `npm run dev`          | Levanta ia-service (IA) + backend  |
| `npm run dev:backend`  | Solo el backend Node               |
| `npm run build`        | Compilar TypeScript                |
| `npm run start`        | Ejecutar versión compilada         |
| `npm run prisma:generate` | Generar cliente Prisma          |
| `npm run prisma:migrate`  | Ejecutar migraciones            |
| `npm run prisma:seed`     | Cargar datos iniciales           |
| `npm test`            | Ejecutar tests                      |
| `npm run test:watch`  | Tests en modo watch                 |

### Frontend

| Comando          | Descripción               |
| ---------------- | ------------------------- |
| `npm run dev`    | Servidor de desarrollo    |
| `npm run build`  | Compilar para producción  |
| `npm run preview`| Vista previa de la build  |

### Mobile

| Comando          | Descripción                  |
| ---------------- | ---------------------------- |
| `npm start`      | Iniciar Expo                 |
| `npm run android`| Abrir en Android             |
| `npm run ios`    | Abrir en iOS                 |
| `npm run web`    | Abrir en navegador           |

## Testing

```bash
cd backend
npm test
```

Las pruebas existentes cubren utilidades y validaciones internas.

## Desarrollo local

### Backend + IA

```powershell
cd backend
npm run dev
```

Ese único comando:

- arranca **ia-service** (FastAPI + YOLO11n real) en el puerto `8000`, dentro de una
  ventana PowerShell aparte donde se ven los logs del modelo;
- arranca el **backend Node** en la terminal actual.

Usa el **modelo real**: el backend llama siempre a `ia-service` por HTTP usando
`VISION_IA_URL=http://127.0.0.1:8000`. No existe un modo simulado: si
`VISION_IA_URL` no está definida, la búsqueda por visión responde `503`.

Requisitos:

- `ia-service/.venv` creado (`py -3.11 -m venv .venv` y
  `.\.venv\Scripts\python.exe -m pip install -r requirements.txt` dentro de `ia-service/`);
- `backend/.env` con `VISION_IA_URL="http://127.0.0.1:8000"` y
  `VISION_IA_KEY` igual al de `ia-service/.env`;
- `ia-service/.env` con al menos `VISION_IA_KEY` (mismo valor que en el backend).

Ambos `.env` se leen solos; `dev.ps1` no define ninguna variable ni muestra secretos.
Si falta alguna, avisa por pantalla indicating el nombre (nunca el valor).

Detalles de comportamiento:

- si `ia-service` ya responde en `/vision/health`, se reutiliza y no se abre una
  segunda ventana;
- si el puerto 8000 lo ocupa otro proceso que no es `ia-service`, avisa y **no mata nada**;
- el backend usa el `PORT` de `backend/.env`; si el puerto está ocupado aparece el
  `EADDRINUSE` normal, sin cerrar procesos automáticamente;
- con `Ctrl+C` se detiene el backend y se cierra la ventana de `ia-service` que abrió
  este script.

El **frontend no se inicia** con este comando. Si lo necesitas, levánzalo aparte:

```powershell
cd frontend
npm run dev
```

## API

La API utiliza el prefijo `/api`.

### Autenticación

| Método | Ruta             | Autenticación | Descripción        |
| ------ | ---------------- | ------------- | ------------------ |
| POST   | `/auth/login`    | No            | Iniciar sesión     |
| POST   | `/auth/register` | Admin         | Crear usuario      |
| GET    | `/auth/me`       | Sí            | Usuario actual     |

### Productos

| Método | Ruta                    | Autenticación       | Descripción                   |
| ------ | ----------------------- | ------------------- | ----------------------------- |
| GET    | `/products`             | Sí                 | Listar productos              |
| GET    | `/products/filters`     | Sí                 | Filtros de productos          |
| GET    | `/products/:id`         | Sí                 | Detalle de producto           |
| POST   | `/products`             | Admin               | Crear producto                |
| PUT    | `/products/:id`         | Admin               | Actualizar producto           |
| DELETE | `/products/:id`         | Admin               | Eliminar producto             |
| POST   | `/products/search-image`| Sí                 | Buscar por imagen (OCR)       |
| POST   | `/products/import`      | Admin               | Importar desde Excel          |

> Las lecturas de productos son **internas** y exigen token: devuelven existencias por
> ubicación y precios. El catálogo anónimo del sitio es `/public/products`
> (ver la sección "Público" más abajo), que expone solo disponibilidad por umbral y nunca
> costos, stock exacto ni ubicaciones.

### Inventario

| Método | Ruta                      | Autenticación | Descripción             |
| ------ | ------------------------- | ------------- | ----------------------- |
| GET    | `/inventory`              | Sí            | Consultar inventario    |
| GET    | `/inventory/product/:id`  | Sí            | Stock por producto      |
| PUT    | `/inventory/:id`          | Admin + Inventario | Actualizar stock  |

`/inventory` y `/inventory/product/:id` admiten ADMIN, INVENTARIO y TIENDA; un TIENDA solo
ve los inventarios de su propia ubicación y no puede ampliarlo con `?locationId`. El ajuste
de stock es solo para ADMIN e INVENTARIO: un TIENDA lo mueve vendiendo, reposando o
solicitando, nunca editando el registro. Ninguna de estas rutas devuelve costo de compra ni
precio mayorista en la lectura.

### Ubicaciones

| Método | Ruta           | Autenticación | Descripción        |
| ------ | -------------- | ------------- | ------------------ |
| GET    | `/locations`   | Sí            | Listar ubicaciones |

### Ventas

| Método | Ruta               | Autenticación | Descripción          |
| ------ | ------------------ | ------------- | -------------------- |
| GET    | `/sales`           | Sí            | Listar ventas        |
| GET    | `/sales/:id`       | Sí            | Detalle de venta     |
| GET    | `/sales/:id/nota`  | Sí            | Nota de venta (HTML) |
| POST   | `/sales`           | Sí            | Registrar venta      |

### Ventas mayoristas

| Método | Ruta                  | Autenticación | Descripción               |
| ------ | --------------------- | ------------- | ------------------------- |
| GET    | `/wholesale`          | Sí            | Listar ventas mayoristas  |
| POST   | `/wholesale`          | Sí            | Registrar venta mayorista |
| POST   | `/wholesale/import`   | Admin         | Importar desde Excel      |

### Devoluciones

| Método | Ruta                      | Autenticación | Descripción                |
| ------ | ------------------------- | ------------- | -------------------------- |
| GET    | `/returns`                | Sí            | Listar devoluciones        |
| GET    | `/returns/recent-sales`   | Sí            | Ventas recientes           |
| GET    | `/returns/sale/:saleId`   | Sí            | Detalle de venta para dev. |
| POST   | `/returns`                | Sí            | Registrar devolución       |

### Movimientos

| Método | Ruta           | Autenticación | Descripción                  |
| ------ | -------------- | ------------- | ---------------------------- |
| GET    | `/movements`   | Sí            | Listar movimientos           |
| POST   | `/movements`   | Sí            | Registrar movimiento         |

### Solicitudes

| Método | Ruta              | Autenticación | Descripción               |
| ------ | ----------------- | ------------- | ------------------------- |
| GET    | `/requests`       | Sí            | Listar solicitudes        |
| GET    | `/requests/:id`   | Sí            | Detalle de solicitud      |
| POST   | `/requests`       | Sí            | Crear solicitud           |
| PUT    | `/requests/:id`   | Sí            | Actualizar estado         |
| DELETE | `/requests/:id`   | Sí            | Cancelar solicitud        |

### Costos

| Método | Ruta                      | Autenticación | Descripción              |
| ------ | ------------------------- | ------------- | ------------------------ |
| GET    | `/costs`                  | Sí            | Listar costos            |
| POST   | `/costs`                  | Admin         | Crear costo              |
| PUT    | `/costs/:id`              | Admin         | Actualizar costo         |
| DELETE | `/costs/:id`              | Admin         | Eliminar costo           |
| GET    | `/costs/invoice/:file`    | Sí            | Obtener factura          |

### Precios

| Método | Ruta                  | Autenticación | Descripción          |
| ------ | --------------------- | ------------- | -------------------- |
| GET    | `/prices`             | Sí            | Listar precios       |
| PUT    | `/prices/:productId`  | Sí            | Actualizar precios   |
| POST   | `/prices/apply`       | Sí            | Aplicar porcentajes  |
| GET    | `/prices/export`      | Sí            | Exportar precios     |

### Pagos

| Método | Ruta                    | Autenticación | Descripción          |
| ------ | ----------------------- | ------------- | -------------------- |
| GET    | `/payments`             | Sí            | Listar pagos         |
| POST   | `/payments`             | Sí            | Registrar pago       |
| GET    | `/payments/summary/:id` | Sí            | Resumen de pagos     |

### Reportes

| Método | Ruta                  | Autenticación | Descripción              |
| ------ | --------------------- | ------------- | ------------------------ |
| GET    | `/reports/sales`      | Sí            | Reporte de ventas        |
| GET    | `/reports/inventory`  | Sí            | Reporte de inventario    |
| GET    | `/reports/suppliers`  | Sí            | Reporte de proveedores   |
| GET    | `/reports/monthly`    | Sí            | Reporte mensual          |

### Dashboard

| Método | Ruta           | Autenticación | Descripción        |
| ------ | -------------- | ------------- | ------------------ |
| GET    | `/dashboard`   | Sí            | Estadísticas       |

### Permisos

| Método | Ruta                          | Autenticación | Descripción           |
| ------ | ----------------------------- | ------------- | --------------------- |
| GET    | `/permissions/roles`          | Sí            | Listar roles          |
| GET    | `/permissions/roles/modules`  | Sí            | Módulos por rol       |
| PUT    | `/permissions/roles/:id/permissions` | Admin | Actualizar permisos   |
| PUT    | `/permissions/roles/:id/columns`    | Admin | Actualizar columnas   |
| GET    | `/permissions/audit`          | Admin         | Log de auditoría      |
| GET    | `/permissions/permissions/me` | Sí            | Mis permisos          |

### Usuarios

| Método | Ruta                     | Autenticación | Descripción          |
| ------ | ------------------------ | ------------- | -------------------- |
| GET    | `/users`                 | Admin         | Listar usuarios      |
| GET    | `/users/roles`           | Admin         | Listar roles         |
| POST   | `/users`                 | Admin         | Crear usuario        |
| PUT    | `/users/:id`             | Admin         | Actualizar usuario   |
| DELETE | `/users/:id`             | Admin         | Eliminar usuario     |
| GET    | `/users/me/preferences`  | Sí            | Mis preferencias     |
| PUT    | `/users/me/preferences`  | Sí            | Guardar preferencias |

### Clientes

| Método | Ruta              | Autenticación | Descripción        |
| ------ | ----------------- | ------------- | ------------------ |
| GET    | `/customers`      | Sí            | Listar clientes    |
| GET    | `/customers/:id`  | Sí            | Detalle de cliente |
| POST   | `/customers`      | Sí            | Crear cliente      |
| PUT    | `/customers/:id`  | Sí            | Actualizar cliente |

### Proveedores

| Método | Ruta              | Autenticación | Descripción         |
| ------ | ----------------- | ------------- | ------------------- |
| GET    | `/suppliers`      | Sí            | Listar proveedores  |
| GET    | `/suppliers/:id`  | Sí            | Detalle de proveedor|
| POST   | `/suppliers`      | Sí            | Crear proveedor     |
| PUT    | `/suppliers/:id`  | Sí            | Actualizar proveedor|
| DELETE | `/suppliers/:id`  | Sí            | Eliminar proveedor  |

### Notificaciones

| Método | Ruta                  | Autenticación | Descripción            |
| ------ | --------------------- | ------------- | ---------------------- |
| GET    | `/notifications`      | Sí            | Listar notificaciones  |
| PUT    | `/notifications/:id/read` | Sí        | Marcar como leída      |
| PUT    | `/notifications/read-all` | Sí        | Marcar todas leídas    |

### Catálogo público

| Método | Ruta                       | Autenticación | Descripción              |
| ------ | -------------------------- | ------------- | ------------------------ |
| GET    | `/public/products`         | No            | Catálogo de productos    |
| GET    | `/public/products/:id`     | No            | Detalle de producto      |
| GET    | `/public/filters`          | No            | Filtros disponibles      |
| GET    | `/public/filters/models`   | No            | Modelos por marca        |
| GET    | `/public/filters/years`    | No            | Años por marca/modelo    |
| GET    | `/public/importers`        | No            | Importadoras             |

### Búsqueda por imagen

El sistema dispone de búsqueda por imagen mediante OCR.

Esta funcionalidad se encuentra pendiente de revisión para diferenciar entre el flujo público del catálogo y el uso interno autenticado.

## Deployment

### Backend

El backend se encuentra preparado para despliegue en Railway.

### Frontend

El frontend se encuentra preparado para despliegue en Vercel.

### Base de datos

La base de datos de producción utiliza PostgreSQL alojado en Neon.

Las credenciales de producción deben configurarse únicamente mediante variables de entorno de las plataformas de despliegue y nunca almacenarse dentro del repositorio.

## Seguridad

Consideraciones generales del proyecto:

* los secretos deben almacenarse mediante variables de entorno;
* los archivos `.env` no deben subirse al repositorio;
* las contraseñas se almacenan mediante hash;
* las rutas privadas requieren autenticación y autorización según rol;
* los uploads deben validarse antes de ser procesados;
* las funcionalidades públicas no deben exponer información interna del inventario.

## Integración continua, Playwright y entrega a staging

El workflow [RepuestoPro CI](.github/workflows/ci.yml) se activa con cada Pull Request, con pushes a `main` o manualmente desde Actions. Ejecuta cinco comprobaciones independientes: frontend, backend, Python, Playwright e imagen Docker. El check **CI obligatoria** exige que las cinco terminen correctamente. Un fallo, una cancelación o un componente omitido impiden que ese check apruebe. Las acciones están fijadas a commits oficiales y el token del workflow solo tiene lectura del repositorio. No se usan secretos productivos ni `pull_request_target`.

Frontend instala con `npm ci`, comprueba TypeScript, ejecuta Vitest y compila. Backend genera el cliente Prisma, aplica las migraciones existentes únicamente a PostgreSQL temporal, compila y ejecuta pruebas unitarias e integración comercial. Python comprueba los contratos, escenarios, preprocesamiento, inferencia e integridad del modelo oficial y del comparador. **No se entrena ni se vuelve a evaluar TEST en CI.** Los archivos publicados se comparan por hash antes y después de las pruebas.

Playwright usa Chromium contra el frontend compilado, la API Express real, PostgreSQL temporal y el runtime Python fijado. El login usa cuentas ficticias creadas en la base de CI. Se prueban permisos ADMIN/TIENDA/INVENTARIO, códigos HTTP, historial, producto y tienda, recarga, gráficos, predicción, escenarios, validaciones, abstención, reposición y exportación. Una segunda API con intérprete inexistente comprueba el error real de indisponibilidad. Un caso de interfaz redirige solo esa solicitud hacia la API de fallo. No se simulan las predicciones válidas.

Los reportes JUnit y HTML, logs y evidencia de fallos quedan como artefactos de Actions durante 14 días. Playwright conserva captura, video y traza cuando una prueba falla. Los estados de sesión de `.playwright/.auth/` no se suben ni se incluyen en los artefactos. Las credenciales presentes en el arnés son exclusivamente fixtures de la base temporal, nunca cuentas del negocio.

Verificación local del 1 de diciembre de 2026: 246 pruebas unitarias/HTTP backend, 183 de integración comercial, 311 frontend, 99 Python, nueve del comparador y 15 Playwright aprobadas. La prueba del check obligatorio comprueba rechazo de fallos, cancelaciones y componentes omitidos. TypeScript y builds correctos, workflow validado con actionlint 1.7.12 e imagen Linux construida y comprobada sin red. Se conservaron los 612 archivos protegidos por el control CI. Los dos PostgreSQL temporales y los servidores del arnés se cerraron al terminar. Estos resultados son locales, no una ejecución ya realizada en GitHub Actions.

Primera ejecución remota del PR 56: frontend, Python, Playwright y Docker aprobaron. Backend detectó dos dependencias de rutas locales de Python. La corrección acepta `DEMAND_PYTHON` como comando de PATH, además de una ruta completa, y el validador de errores usa ese mismo intérprete. La reproducción en Linux detectó también metadata `WindowsPath` dentro del artefacto histórico 2.2.0. Su adaptador conserva esa metadata como `PureWindowsPath`, sin cambiar el archivo, los parámetros aprendidos o la política. Reutiliza el validador congelado con una dependencia privada de carga, comprueba los mismos bytes por SHA-256 antes de deserializar y no modifica globalmente pathlib o joblib. La comprobación de equivalencia usa las 504 emisiones VALIDATION ya guardadas, sin entrenar ni reevaluar TEST. Los reportes se publican permitiendo archivos ocultos únicamente dentro de las rutas de salida declaradas. `.playwright/.auth/` sigue excluida. La corrección pasó 247 pruebas backend tanto en Windows como en Linux con Node 24, además de ocho comprobaciones del replay y del hash en ambas plataformas. Los 612 archivos protegidos permanecieron intactos. Es necesario subir esta corrección al mismo PR para obtener una ejecución remota nueva.

| Ambiente | Datos y finalidad |
|---|---|
| Desarrollo | Instalación local de Erika o Ross. No se reutiliza para preparar las cuentas de CI |
| CI | PostgreSQL desechable `repuestopro_ci`, loopback, cuentas ficticias y servicios temporales |
| Staging | Paquete de frontend e imagen Docker entregado después de CI aprobado en `main` o ejecución manual |
| Producción | Entorno operativo separado. Este workflow no despliega ni ejecuta migraciones allí |

La entrega continua prepara `staging-package` solo en repositorios privados mientras se aclara la publicación de modelos y derivados, con frontend, imagen Docker, commit y checksums. Su imagen se prueba sin red y sin arrancar migraciones. El paquete no constituye un despliegue. El frontend usa `/api`, por lo que staging debe enrutar esa ruta a su backend. El arranque normal del backend conserva la política de migraciones descrita antes. Configurar en GitHub el environment `staging` y sus aprobaciones antes de una entrega administrada. Las ejecuciones de PR no publican ese paquete.

### Ejecutar Playwright localmente

Utilizar una base Docker nueva, sin datos reales, desde la raíz del repositorio. El arnés rechaza URLs remotas y bases con un nombre distinto de `repuestopro_ci`. No ejecutar estos comandos con el `.env` operativo. Los puertos 4173, 4310, 4311 y 55439 deben estar libres.

```powershell
docker run --rm -d --name repuestopro-ci-local -e POSTGRES_USER=ci -e POSTGRES_PASSWORD=ci-local-only -e POSTGRES_DB=repuestopro_ci -p 127.0.0.1:55439:5432 postgres:16.14
$env:REPUESTOPRO_CI='1'
$env:DATABASE_URL='postgresql://ci:ci-local-only@127.0.0.1:55439/repuestopro_ci'
npm ci --prefix backend
npm ci --prefix frontend
npm --prefix backend run ci:prepare
# Instalar antes el runtime Python según ml/demand/README.md.
# Con un Python alternativo, definir DEMAND_PYTHON con su ruta.
$env:VITE_API_URL='http://127.0.0.1:4310/api'
npm --prefix frontend run build
npm --prefix frontend exec -- playwright install chromium
npm --prefix frontend run test:e2e:typecheck
npm --prefix frontend run test:e2e
docker stop repuestopro-ci-local
```

Playwright inicia y cierra las dos API de prueba y el frontend. No inicia el planificador comercial de reposición. Si falla una prueba, consultar `frontend/playwright-report/index.html` o ejecutar `npm --prefix frontend run test:e2e:report`. Detener el contenedor propio al terminar, incluso tras un fallo. En Actions, PostgreSQL y los servicios se eliminan al finalizar cada job. Las pruebas API e interfaz siguen la [configuración oficial de servidores de Playwright](https://playwright.dev/docs/test-webserver).

### Activar la protección real de main

El YAML por sí solo no prohíbe hacer merge. Ross debe subir los archivos mediante su flujo académico y abrir un PR. Después de la primera ejecución, una persona con administración debe entrar en **Settings → Branches → Add branch protection rule**, seleccionar `main`, exigir PR con una aprobación, descartar aprobaciones antiguas, exigir el check **CI obligatoria**, exigir rama actualizada y resolución de conversaciones, aplicar también a administradores e impedir force push y borrado. La [configuración de referencia](.github/branch-protection-main.json) registra esos criterios. Si ya existe una política más fuerte, conservar sus restricciones adicionales.

Verificar con un PR que el merge quede bloqueado mientras CI falla o está pendiente. No se afirma que la protección remota o una ejecución en Actions estén activadas por crear estos archivos locales. GitHub administra esa política fuera del repositorio. Consultar la [documentación de checks obligatorios](https://docs.github.com/en/pull-requests/reference/status-checks).

La compilación y las pruebas funcionales no certifican ausencia de vulnerabilidades. La instalación detectó alertas anteriores en herramientas de desarrollo, incluidas Vite y Vitest. Su corrección completa requiere revisar actualizaciones mayores por separado. No se aplicó `npm audit fix --force` ni se presentan esas alertas como resueltas al añadir Playwright.

## Licencia

Proyecto académico universitario — 9.° semestre.

### Revisión de publicación de la copia personal (1 de diciembre de 2026)

La copia personal debe permanecer privada hasta cerrar la revisión de derechos y privacidad. Que CI apruebe no autoriza publicar datos ni acredita ausencia de secretos. No se asigna una licencia nueva al código del equipo ni a fuentes de terceros en esta revisión.

El seed local ya no incluye contraseñas predeterminadas. Antes de `npm run prisma:seed`, definir en el `.env` local `DEMO_ADMIN_PASSWORD`, `DEMO_STORE_PASSWORD`, `DEMO_INVENTORY_PASSWORD` y `DEMO_SELLER_PASSWORD`, de al menos 16 caracteres y hasta 72 bytes UTF-8 sin espacios exteriores (límite de bcrypt). Todas se validan antes de escribir datos. El seed sigue requiriendo `ALLOW_DEMO_DATA=1`, PostgreSQL en localhost y una base dedicada terminada en `_demo`. Nunca usar claves operativas. `JWT_SECRET` también debe configurarse de forma independiente. No ejecutar seed para actualizar cuentas existentes de producción.

Las cuentas nuevas de demo utilizan `admin@demo.example.invalid`, `tienda1@demo.example.invalid`, `tienda2@demo.example.invalid`, `tienda3@demo.example.invalid`, `inventario@demo.example.invalid` y `vendedor@demo.example.invalid`. Los contactos de proveedores, clientes e importadoras son ficticios, sin teléfonos ni NIT y con correos reservados `.invalid` cuando corresponde. No se modificó ninguna base ni se eliminaron registros existentes. Las claves anteriores permanecen en el historial y no deben reutilizarse.

Ross declaró el 1 de diciembre de 2026 que las antiguas claves demo y la antigua clave JWT solo se usaron en demostraciones locales, que los contactos históricos son ficticios y que Erika y Ross aceptan conservar visibles sus correos de autor. Es una declaración del equipo, sin validación contra servicios operativos. Pendientes de autorización: aceptar o retirar, en una entrega pública permitida, los identificadores de cuenta e infraestructura visibles en capturas históricas, y acreditar el alcance de publicación de derivados de M5/Favorita. El permiso académico registrado no equivale a autorización automática para redistribuir. Las fuentes RAW/curated externas permanecen excluidas de Git. La licencia y los avisos del modelo de visión también requieren revisión del equipo antes de publicar.

La revisión cubrió 169 commits hasta `d85cb7d9`, 2.191 versiones de archivos, los miembros del ZIP de evidencia y las entradas del archivo del modelo de visión como bytes, sin deserializar modelos. Se completó OCR local sin red sobre las 58 versiones de imágenes y revisión manual de coincidencias seleccionadas. No se detectaron tokens o contraseñas legibles; las tres capturas de Neon conservan identificadores de cuenta, proyecto y conexión, con contraseña enmascarada. El OCR no certifica ausencia absoluta de datos. Se revisaron los siete logs y siete artefactos de la ejecución personal `46738618970`, incluidos el ZIP interno del reporte Playwright, la imagen Docker y el paquete staging. Se verificaron los SHA-256 de descarga, los checksums internos de staging y que su imagen coincide con el artefacto Docker. No aparecieron `.env`, sesiones `.auth`, originales externos ni patrones de credenciales operativas en el alcance inspeccionado. Se excluyó del escaneo de contenido el sistema operativo y dependencias de terceros de la imagen; sí se revisaron los nombres y contenidos seleccionados de la aplicación propia y la configuración de la imagen. Las contraseñas del seed de aquel commit son las demo históricas declaradas por Ross, no se modificaron artefactos remotos. Eliminar datos del árbol actual no los elimina del historial. Esta revisión no autoriza reescribirlo ni cambiar la visibilidad del repositorio.


Las reglas primarias de Favorita (secciones 7 y 8) permiten uso académico bajo condiciones, restringen distribuir sus datos y limitan compartir código basado en ellos a la plataforma de la competición: https://www.kaggle.com/competitions/favorita-grocery-sales-forecasting/rules. La revisión no establece que toda estadística agregada o simulación sea jurídicamente el dato original; tampoco acredita permiso general de publicación externa. M5 conserva su revisión académica condicionada, sin atribuir la licencia de un código ganador a los datos. La consulta actual no aportó una autorización adicional para liberar el historial completo.

Para visión se conservaron los avisos upstream en `ia-service/models/THIRD_PARTY_NOTICES.txt` y `AGPL-3.0-UPSTREAM.txt`. Ultralytics incluye modelos entrenados en su guía AGPL/Enterprise: https://www.ultralytics.com/license. Añadir avisos no prueba cumplimiento completo ni concede derechos de otras fuentes. Carparts-Seg cita a Gianmarco Russo, proyecto car-seg de Roboflow con CC BY 4.0, y requiere conservar atribución e indicar las transformaciones documentadas. No se cambió la licencia del código del equipo ni se alteró el modelo.

Como prevención de distribución automática, el workflow conserva todas las pruebas CI y la construcción Docker en repositorios públicos, pero exporta la imagen y genera el paquete staging únicamente si el repositorio es privado. Este control no oculta los archivos ya versionados, no cambia la visibilidad y no sanea el historial. Tampoco elimina artefactos anteriores. La protección de rama sigue dependiendo de permisos administrativos y del plan de GitHub.


La revisión activa y sus límites constan en [ci/publication-review.json](ci/publication-review.json). La metadata oficial de Kaggle confirma Apache 2.0 para `gpiosenka/car-parts-40-classes` versión 3 y MIT para `khaledchawa/car-engine-bay-pictures` versión 2, coincidentes con las versiones declaradas en el manifest local; esto no certifica identidad binaria de las descargas históricas. Los avisos de visión conservan autores, URLs y transformaciones. Estos hallazgos cierran la duda sobre esas dos licencias de dataset, pero no equivalen al cumplimiento completo de AGPL ni habilitan liberar derivados de otras fuentes.
