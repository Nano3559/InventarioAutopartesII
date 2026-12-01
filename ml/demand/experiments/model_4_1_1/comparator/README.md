# Actualización del 1 de diciembre de 2026

La variante C ahora tiene un artefacto final separado en `../candidates/c-train-20261201-01/candidate.joblib` y un manifiesto en `../evaluation/c-train-20261201-01.json`. Es un ajuste nuevo de la configuración C predeclarada sobre las 5.040 filas TRAIN. No reconstruye los pesos perdidos de los folds ni reemplaza sus resultados históricos. No se evaluó VALIDATION o TEST ni se promovió C. El cargador verifica los hashes y parámetros de los tres modelos antes de comparar. Las indicaciones históricas de C indisponible que siguen abajo quedan sustituidas por esta actualización.

# Comparador local de RepuestoPro

Revisión de compatibilidad del 18 de noviembre de 2026: se admite CPython estable 3.11.x, incluida la instalación 3.11.9 del proyecto. scikit-learn, NumPy, pandas y joblib deben coincidir exactamente con el registro experimental. Se mantienen las huellas de los artefactos, el orden de características y la validación del preprocesamiento. No se cambia el entorno registrado del entrenamiento histórico.

La regresión compara las emisiones de ambos modelos sobre 504 entradas DEMO ya guardadas, sin abrir resultados observados ni TEST. Esa comprobación verifica equivalencia numérica en el entorno compatible. No constituye una nueva evaluación predictiva ni activa el candidato D. La variante C continúa sin artefacto persistido.

Desde la raíz del repositorio, en PowerShell:

```powershell
$comparador = 'ml/demand/experiments/model_4_1_1/comparator'
& ml/demand/.venv/Scripts/python.exe -B -m streamlit run "$comparador/streamlit_app.py" --server.address 127.0.0.1 --browser.gatherUsageStats false
```

La misma función de comparación está disponible por CLI:

```powershell
& ml/demand/.venv/Scripts/python.exe -B "$comparador/compare_models.py" --list
& ml/demand/.venv/Scripts/python.exe -B "$comparador/compare_models.py" --product 53 --store 6 --month 2026-11
& ml/demand/.venv/Scripts/python.exe -B "$comparador/compare_models.py" --snapshot calendar-2026-6-5-november
& ml/demand/.venv/Scripts/python.exe -B -m unittest discover -v -s "$comparador/tests"
```

Los ID numéricos son los del catálogo. Los selectores de Streamlit muestran los nombres. El comparador admite solo los snapshots DEMO publicados de noviembre de 2026. Todas las lecturas se hacen localmente. La aplicación no activa modelos ni exporta datos a servicios comerciales.

El registro fijado de 4.1.1 conserva el artefacto D. La variante C se muestra como `UNAVAILABLE / ARTIFACT_NOT_PERSISTED`. Para incorporarla se necesita un artefacto C ya entrenado con evidencia verificable y una actualización explícita de este cargador. El comparador no permite cargar archivos externos.

Ver el [informe de compatibilidad y ejemplos](reports/COMPARACION_LOCAL.md).
