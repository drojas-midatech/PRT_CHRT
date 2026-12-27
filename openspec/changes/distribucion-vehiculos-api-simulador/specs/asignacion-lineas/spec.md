# Spec Delta

## Purpose

Asignar líneas instrumentales compatibles a atenciones existentes y mantener su carga sin duplicar los registros de caja.

## ADDED Requirements

### Requirement: Compatibilidad instrumental
El sistema SHALL asignar 4x4 exclusivamente a línea 4. Los vehículos 4x2 u otras tracciones SHALL poder utilizar cualquiera de las líneas 1 a 4 habilitadas y distribuirse uniformemente por carga; la línea 4 también recibe esos vehículos.

#### Scenario: Vehículo 4x4
- **WHEN** la atención corresponde a un 4x4 y la línea 4 está habilitada
- **THEN** se devuelve línea 4 independientemente de la carga de las demás

#### Scenario: Vehículo no 4x4 en línea 4
- **WHEN** la atención no corresponde a un 4x4 y la línea 4 tiene la menor carga
- **THEN** se devuelve línea 4

### Requirement: Balance de carga
El sistema SHALL elegir la línea compatible de menor carga pendiente, desempatar por última asignación más antigua y luego menor número. SHALL serializar decisiones simultáneas y guardar referencia única por atención.

#### Scenario: Llegadas simultáneas
- **WHEN** llegan tres atenciones comunes con las tres líneas vacías
- **THEN** se asigna una a cada línea sin duplicados

### Requirement: Disponibilidad
El sistema SHALL asignar una solicitud aun cuando no haya una línea compatible habilitada, seleccionando la línea compatible de menor carga aunque esté deshabilitada, y SHALL devolver una alerta de contingencia. No se debe dejar la atención pendiente por falta de habilitación.

#### Scenario: Línea compatible cerrada
- **WHEN** solicita asignación un 4x4 con línea 4 cerrada
- **THEN** se asigna a línea 4 y se devuelve una alerta de contingencia

### Requirement: Liberación de carga
El sistema SHALL liberar una asignación solo una vez ante una salida instrumental correlacionada o conciliada. Los eventos de otras líneas SHALL conservarse sin liberar ocupaciones ajenas ni cerrar la revisión completa.

#### Scenario: Múltiples salidas
- **WHEN** un vehículo sale de varias líneas y repite el aviso de su salida instrumental
- **THEN** se conserva el historial y la carga asignada disminuye una sola vez
