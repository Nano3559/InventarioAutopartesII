# Random Forest experimental 4.1.1

Actualización del 1 de diciembre de 2026: la variante C tiene un ajuste final independiente en `candidates/c-train-20261201-01/candidate.joblib`. Se entrenó solo con las 5.040 filas TRAIN y se registró su manifiesto en `evaluation/c-train-20261201-01.json`. El comparador carga oficial, C y D con hashes fijados. No se reabrió TEST, recalcularon métricas históricas o promovió una variante. El comando histórico siguiente no debe repetirse con el mismo identificador, porque sus archivos ya existen.

Experimento offline y sin activar. Las carpetas `configs`, `features`, `training`, `evaluation`, `candidates` y `reports` contienen el protocolo, las transformaciones, el ejecutor, las métricas, el candidato y el informe. El release oficial y 4.1.0 conservan sus archivos.

Desde la raíz del repositorio en PowerShell:

```powershell
& ml/demand/.venv/Scripts/python.exe -B ml/demand/experiments/model_4_1_1/training/run_temporal.py --run-id temporal-01
```

Usa un identificador nuevo para repetir la ejecución. El candidato contiene un pipeline scikit-learn y su orden de entrada. Cuando usa características derivadas, aplicar primero `features/lag_features.py` a las 19 entradas oficiales. Cargar únicamente joblib de procedencia verificada. El modelo se reajusta con TRAIN después de seleccionar por folds, por lo que el informe conserva métricas de los modelos de cada fold y no del reajuste final.
