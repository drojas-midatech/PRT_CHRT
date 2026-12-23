# Spec Delta

## Purpose

Visualizar el reparto de vehículos por las cuatro líneas y evaluar carga mediante escenarios aislados de los datos reales.

## ADDED Requirements

### Requirement: Vista de distribución
El simulador SHALL mostrar cuatro líneas, habilitación, colas, vehículos identificados como 4x4 o comunes y métricas de carga y liberación, usando etiquetas además de color.

#### Scenario: Asignación visual
- **WHEN** se genera un 4x4 con línea 4 habilitada
- **THEN** el vehículo aparece asignado gráficamente a línea 4

### Requirement: Controles reproducibles
El simulador SHALL permitir entradas manuales y automáticas con semilla, proporción 4x4, pausa, avance por evento, velocidad y reinicio.

#### Scenario: Repetición
- **WHEN** se repite una semilla con parámetros y acciones iguales
- **THEN** se obtiene la misma secuencia de asignaciones

### Requirement: Aislamiento y reglas compartidas
El simulador SHALL aplicar el mismo algoritmo sobre datos simulados separados, sin modificar PNL ni las asignaciones reales y sin gestionar cierre de revisiones.

#### Scenario: Reinicio
- **WHEN** se reinicia la simulación
- **THEN** solo se limpia su estado en memoria
