# Spec Delta

## Purpose

Asignar líneas instrumentales compatibles a atenciones existentes y mantener su carga sin duplicar los registros de caja.

## ADDED Requirements

### Requirement: Compatibilidad instrumental
El sistema SHALL asignar 4x4 a línea 4. Los vehículos 4x2 u otras tracciones SHALL distribuirse uniformemente entre las líneas 1, 2 y 3 habilitadas; si ninguna de ellas está habilitada, SHALL permitir que la línea 4 reciba esos vehículos como respaldo. La línea 4 conserva prioridad funcional para los 4x4.

#### Scenario: Vehículo 4x4
- **WHEN** la atención corresponde a un 4x4 y la línea 4 está habilitada
- **THEN** se devuelve línea 4 independientemente de la carga de las demás

#### Scenario: Vehículo no 4x4 sin líneas comunes
- **WHEN** la atención no corresponde a un 4x4 y las líneas 1, 2 y 3 están deshabilitadas
- **THEN** se devuelve línea 4 si está habilitada

### Requirement: Balance de carga
El sistema SHALL elegir la línea compatible de menor carga pendiente, desempatar por última asignación más antigua y luego menor número. SHALL serializar decisiones simultáneas y guardar referencia única por atención.

#### Scenario: Llegadas simultáneas
- **WHEN** llegan tres atenciones comunes con las tres líneas vacías
- **THEN** se asigna una a cada línea sin duplicados

### Requirement: Disponibilidad
El sistema SHALL dejar pendiente una solicitud sin línea compatible habilitada y asignarla por antigüedad al habilitarse una compatible, conservando las asignaciones anteriores de líneas cerradas.

#### Scenario: Línea 4 cerrada
- **WHEN** solicita asignación un 4x4 con línea 4 cerrada
- **THEN** se devuelve pendiente sin derivarlo a una línea incompatible

### Requirement: Liberación de carga
El sistema SHALL liberar una asignación solo una vez ante una salida instrumental correlacionada o conciliada. Los eventos de otras líneas SHALL conservarse sin liberar ocupaciones ajenas ni cerrar la revisión completa.

#### Scenario: Múltiples salidas
- **WHEN** un vehículo sale de varias líneas y repite el aviso de su salida instrumental
- **THEN** se conserva el historial y la carga asignada disminuye una sola vez
