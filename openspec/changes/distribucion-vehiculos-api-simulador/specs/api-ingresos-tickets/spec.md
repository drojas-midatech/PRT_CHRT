# Spec Delta

## Purpose

Integrar la distribución con las atenciones y el ticket ya gestionados por caja, sin duplicar esos procesos en dist.

## ADDED Requirements

### Requirement: Identidad de atención y detalle
La API SHALL usar ID_ATENCION de prt_atencion como identidad única de asignación y relacionar prt_atencion_detalle por ID_ATENCION. SHALL reconocer ID_ATENCION_DETALLE como identidad del detalle sin crear otra asignación por cada detalle.

#### Scenario: Atención con varios detalles
- **WHEN** una atención tiene tres registros de detalle y caja solicita su línea dos veces
- **THEN** se crea una sola asignación y ambas respuestas contienen su mismo identificador

### Requirement: Consulta de colas y carga
La API SHALL ofrecer cola paginada por línea ordenada por fecha de asignación e identificador, y carga total de vehículos asignados aún no liberados ni cancelados. SHALL incluir líneas deshabilitadas y calcular el total independientemente de la página solicitada.

#### Scenario: Línea con cola paginada
- **WHEN** se consulta una página de diez elementos de una línea con doce asignaciones activas
- **THEN** devuelve diez elementos y carga total doce

### Requirement: Habilitación administrativa
La API SHALL permitir al administrador habilitar y deshabilitar líneas con motivo y auditoría. Deshabilitar SHALL bloquear nuevas asignaciones conservando cola y carga existentes, sin modificar el destino impreso; las salidas existentes SHALL poder liberar carga.

#### Scenario: Deshabilitar con vehículos asignados
- **WHEN** un administrador deshabilita una línea con dos vehículos asignados
- **THEN** conserva su cola y carga dos, excluye la línea de nuevas asignaciones y registra actor y motivo

### Requirement: Fuente de atención
La API SHALL recibir una referencia de atención y resolver su tipo de vehículo desde midatech_chrt_v2_pnl.prt_atencion y prt_atencion_detalle mediante un mapeo verificado. SHALL rechazar datos ambiguos y omitir asignación instrumental cuando el origen indique que no se requiere.

#### Scenario: Tracción desconocida
- **WHEN** no se puede determinar si la atención corresponde a un 4x4
- **THEN** se devuelve 422 sin asignar una línea por defecto

### Requirement: Resolución de tracción por vehículo
La API SHALL resolver ID_TIPO_TRACCION mediante prt_Vehiculo y prt_tipo_traccion cuando ID_VEHICULO esté informado. Solo si ID_VEHICULO es NULL SHALL utilizar la ruta ID_VEHICULO_CIV con su entidad verificada. SHALL clasificar 4x4 mediante códigos confirmados del catálogo, sin deducir de la tracción el requisito instrumental.

#### Scenario: Vehículo CIV
- **WHEN** ID_VEHICULO es NULL e ID_VEHICULO_CIV identifica un vehículo válido
- **THEN** se consulta su tracción y se clasifica usando el catálogo verificado

#### Scenario: Referencia principal inconsistente
- **WHEN** ID_VEHICULO está informado pero no se encuentra el vehículo o su tipo de tracción
- **THEN** se devuelve un error de datos sin sustituir la referencia por ID_VEHICULO_CIV

### Requirement: Respuesta para ticket existente
La API SHALL devolver identificador, estado y número de línea nullable al sistema de caja, responsable de generar e imprimir el ticket. SHALL recuperar la misma asignación en reintentos y consultas.

#### Scenario: Reimpresión
- **WHEN** caja vuelve a consultar la misma atención asignada
- **THEN** obtiene la línea persistida sin consumir otro lugar en la cola

### Requirement: Administración autenticada
La API SHALL autenticar llamadas y ofrecer consulta de líneas y carga. Las modificaciones de habilitación SHALL requerir permiso administrativo y registrar actor y motivo.

#### Scenario: Acceso insuficiente
- **WHEN** una credencial sin permiso administrativo intenta deshabilitar una línea
- **THEN** se devuelve 403 sin cambiar la línea

### Requirement: Eventos de salida
El módulo Evaluador SHALL enviar a la API `idAtencion`, `lineaEfectiva` y `fechaSalida`; `eventoId` será opcional. La API SHALL resolver la asignación por `ID_ATENCION`, registrar la línea efectiva y consultar múltiples eventos SW-MAQUINARIA por atención. SHALL deduplicar reintentos idénticos y devolver 409 ante contenido contradictorio del mismo evento.

#### Scenario: Dos líneas efectivas
- **WHEN** llegan eventos distintos de dos líneas para la misma atención
- **THEN** ambos se conservan sin sobrescribir el destino asignado ni cerrar la revisión
