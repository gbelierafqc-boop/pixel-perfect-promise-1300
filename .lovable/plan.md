# CRM 300 ARGENTINA — arquitectura y diseño inicial

## Objetivo

Un CRM privado y operativo para la consultora, con información persistente y dos cuentas individuales. Administrador e invitado tendrán **exactamente los mismos permisos** sobre marcas, inversores, contactos, mensajes, notas, tareas y reuniones.

Esta propuesta es el primer paso solicitado: todavía no se han creado cuentas, activado servicios ni implementado el sistema. El desarrollo seguirá las etapas indicadas, verificando cada una antes de continuar.

## Diseño inicial

- **Identidad:** CRM 300 ARGENTINA, con una marca tipográfica «300» protagonista en el menú. Negro para navegación y encabezados, blanco para el espacio de trabajo y rojo para acciones principales y selección.
- **Estilo:** sobrio, de consultoría profesional; tipografía Source Sans 3, tablas legibles, bordes finos y esquinas discretas. Sin página institucional ni contenido promocional.
- **Computadora:** menú izquierdo plegable, buscador global arriba y contenido amplio. Acciones de crear, filtrar, importar y exportar siempre próximas al listado correspondiente.
- **Celular:** menú accesible desde el encabezado, indicadores en dos columnas y listados compactos; formularios y fichas a pantalla completa. Las tablas extensas tendrán desplazamiento dentro de su propia sección.
- **Pantalla principal:** indicadores agrupados en Formato y Ventas, distribución por etapas, próximas reuniones, tareas vencidas y actividad reciente. Todos los valores procederán de registros reales; si no hay información, se mostrarán ceros y estados vacíos, no cifras inventadas.
- **Fichas:** encabezado con nombre, estado, responsable y acciones; pestañas Información, Contactos, Conversaciones, Notas, Actividad y Reuniones. Correo, Instagram y WhatsApp serán accesos visibles con su estado real de conexión.

### Distribución orientativa

```text
┌──────────────────┬──────────────────────────────────────────┐
│ 300 ARGENTINA    │ Buscar marcas y personas      Mi cuenta  │
│                  ├──────────────────────────────────────────┤
│ Panel principal  │ Panel principal           Nueva marca    │
│ Formato / Marcas │                                          │
│ Ventas           │ Indicadores de Formato y de Ventas       │
│ Tareas           │                                          │
│ Calendario       │ Etapas comerciales    Próximas reuniones │
│ Actividad        │                                          │
│ Configuración    │ Tareas pendientes     Actividad reciente │
│                  │                                          │
│ Cerrar sesión    │                                          │
└──────────────────┴──────────────────────────────────────────┘
```

## Navegación y operaciones

1. **Panel principal:** total de marcas, contactadas, interesadas, reuniones pendientes, en desarrollo y listas para comercializar; total de inversores, activos, reuniones comerciales, negociaciones abiertas y cierres. Cada indicador abrirá su conjunto de registros.
2. **Formato / Marcas:** listado filtrable, ficha individual, contactos, historial y etapas configurables. Filtros por rubro, cantidad de sucursales, provincia, estado y fecha de contacto.
3. **Ventas:** inversores e interesados, sus fichas y marcas disponibles para comercialización. Una marca puede pertenecer a ambas áreas sin copiar su ficha ni perder información.
4. **Tareas:** vencimiento, responsable, relación con marca o inversor, descripción, prioridad, estado y recordatorios dentro del CRM.
5. **Calendario:** reuniones y vencimientos, con creación, modificación, cancelación y consulta del registro relacionado. Sin sincronización externa ficticia.
6. **Actividad:** historial de modificaciones con autor y fecha; versiones anteriores de notas y comentarios de seguimiento separados de las conversaciones.
7. **Configuración:** etapas, cuentas autorizadas, estado de canales y exportaciones de respaldo. Ambos usuarios tendrán las mismas facultades sobre las operaciones del CRM; las credenciales de servicios se gestionarán fuera del navegador.

## Arquitectura técnica

### Aplicación y persistencia

- Aplicación React con TanStack Start, siguiendo la estructura existente del proyecto; componentes reutilizables, formularios validados y estilos centralizados.
- Propuesta de persistencia: **Lovable Cloud**, que incorpora base de datos PostgreSQL, autenticación y almacenamiento privado de adjuntos. La activación requiere la aprobación correspondiente y no se hará en esta presentación.
- Sin almacenamiento local como sustituto de la base de datos. Los datos se conservarán entre dispositivos y sesiones.
- Lecturas y escrituras privadas con sesión validada en el servidor y permisos en la base de datos. Las consultas estarán paginadas; los indicadores utilizarán conteos completos, no el número de filas de una página.
- Inicio de sesión público, resto del CRM protegido. La dirección `/` conducirá al acceso o al panel según la sesión; no quedará la pantalla vacía de la plantilla.
- Código organizado por área: validaciones compartidas, operaciones de servidor, componentes de fichas y pantallas. Documentación de instalación, funcionamiento y exportación.

### Modelo de información

| Entidad | Función y relaciones |
|---|---|
| Identidades de acceso | Dos cuentas individuales con contraseñas independientes; sin registro público libre. |
| Usuarios autorizados | Lista restringida a las dos identidades habilitadas, comprobada también en cada operación privada. |
| Perfiles confirmados | Nombre visible y preferencias; vinculados a la identidad de acceso. |
| Roles de usuario | Tabla separada de perfiles; las etiquetas administrador e invitado no reducirán permisos del CRM. |
| Marcas | Ficha única compartida entre Formato y Ventas; estado y disponibilidad comercial. |
| Contactos y sucursales | Personas y localizaciones vinculadas a cada marca. |
| Inversores | Ficha única con datos de contacto, ubicación, capital, intereses, origen, asesor y estado comercial. |
| Marca–inversor | Relación de muchos a muchos, sin duplicar fichas. |
| Etapas | Catálogos iniciales para marcas e inversores; etapas de marcas configurables. |
| Conversaciones | Asociadas a una marca o inversor y a un canal concreto. |
| Mensajes y adjuntos | Dirección enviado/recibido, fecha, canal, contacto y archivos privados. |
| Notas y comentarios | Contenido interno separado de mensajes; autoría, versiones y seguimiento. |
| Tareas y reuniones | Responsable, fechas y relación con marca o inversor. |
| Historial de modificaciones | Registro automático de creación, edición y eliminación, con valores anteriores y posteriores. |
| Configuración de canales | Estado real de conexión, sin tokens públicos. |

**Ficha de marca:** nombre, rubro, subrubro, descripción, año de inicio, trayectoria, sucursales propias, franquicias, localizaciones, tipo de local, web, Instagram, Facebook, TikTok, teléfono, WhatsApp, correo, titular, cargo, primer contacto, medio, resultado, reunión, oportunidad y observaciones.

**Etapas iniciales de marcas:** Nueva candidata, Pendiente de investigar, Contactada, Sin respuesta, Respondió, Interesada, Reunión pendiente, Reunión realizada, En desarrollo, Modelo de franquicia terminado, Derivada al área de Ventas y Descartada.

**Ficha de inversor:** nombre y apellido, teléfono, WhatsApp, correo, ciudad, provincia, actividad opcional, capital disponible, rango de inversión, rubros y franquicias de interés, origen, fecha de ingreso, asesor, estado y observaciones.

**Estados de inversores:** Nuevo interesado, Contactado, Respondió, Calificado, Reunión pendiente, Reunión realizada, Propuesta enviada, Negociación, Cerrado y No interesado.

### Seguridad y auditoría

- Solo las dos identidades autorizadas podrán leer o modificar datos; estar autenticado por sí solo no otorgará acceso.
- Los roles y la lista de acceso no podrán modificarse mediante solicitudes ordinarias del navegador ni permitir autoasignación de permisos.
- Permisos explícitos y políticas por tabla; archivos en almacenamiento privado con accesos temporales autorizados.
- Autor y hora asignados desde la sesión y la base de datos, no aceptados como datos arbitrarios del formulario.
- Historial automático protegido contra edición directa. Las eliminaciones de registros operativos conservarán su rastro de auditoría.
- Cierre de sesión limpiará información privada de la sesión y de la memoria de consultas.
- Recuperación de contraseña con pantalla específica; alta controlada de las dos cuentas sin compartir claves en el chat.
- Pruebas para acceso anónimo denegado, tercera cuenta denegada, mismos permisos para ambas cuentas y aislamiento correcto de conversaciones por ficha.

## Comunicaciones e integraciones

Primero se implementará el **registro manual real** de mensajes enviados y recibidos, con fecha, canal, contacto y adjuntos. Registrar un mensaje no significará que el CRM lo haya enviado.

Gmail, Instagram y WhatsApp mostrarán **Pendiente de configuración** hasta contar con una conexión oficial verificada. La arquitectura permitirá adaptadores por proveedor, credenciales guardadas como secretos y recepción por puntos de entrada con verificación del emisor.

La conexión efectiva dependerá de permisos de Google o Meta, requisitos de las cuentas empresariales y posibles cargos. Antes de activar envíos o contratar servicios se explicarán las condiciones y se pedirá autorización. No se incorporará IA ni mensajería paga por defecto.

## Importación, exportación y respaldo

- Importar `.csv` y `.xlsx` con vista previa, asignación de columnas, validación y detalle de errores; confirmar antes de guardar y resolver posibles duplicados.
- Exportar marcas e inversores a CSV y Excel; exportar también conversaciones, mensajes, notas e historial.
- Respaldo completo mediante archivos estructurados con identificadores y relaciones; descarga separada de adjuntos privados y comprobación de integridad.
- Procedimiento documentado de exportación periódica manual, con recordatorio interno. No afirmar que existe una copia automática si no está configurada y verificada.
- Protección contra fórmulas maliciosas al exportar contenido a hojas de cálculo.

## Costos y límites

Se priorizarán bibliotecas gratuitas y de código abierto. No se activarán planes pagos, recargas automáticas ni servicios de envío sin autorización.

**No es posible garantizar costo cero permanente:** Lovable Cloud tiene un cupo gratuito mensual de uso y consume créditos por encima de él; quedarse sin créditos puede suspender el servicio tras el período de gracia. La sostenibilidad deberá comprobarse con el uso real. Esta propuesta no activa Cloud ni modifica la facturación.

Si el requisito es un límite económico estrictamente cero, habrá que confirmar las condiciones del alojamiento y su capacidad antes de habilitar la persistencia; una alternativa externa requiere vinculación por parte de la propietaria. El código y las exportaciones se documentarán para reducir dependencia de servicios.

## Desarrollo por etapas y verificación

1. **Diseño y navegación:** construir las pantallas operativas y comprobar legibilidad y navegación en computadora y celular, sin simular datos de negocio.
2. **Base de datos y autenticación:** habilitar la persistencia aprobada, configurar las dos cuentas y verificar acceso permitido y denegado.
3. **Formato:** crear, consultar, editar, filtrar y eliminar marcas; comprobar que los cambios se conservan al recargar.
4. **Ventas:** mismo ciclo para inversores; vincular varias marcas sin duplicaciones y verificar transferencia compartida entre áreas.
5. **Conversaciones y notas:** registrar mensajes manuales por canal, adjuntos privados y notas versionadas; verificar autoría y aislamiento entre fichas.
6. **Tareas, reuniones y estadísticas:** crear y completar tareas, gestionar reuniones y comprobar conteos con registros reales.
7. **Importaciones e integraciones:** validar importación y exportación; preparar los canales oficiales. La conexión externa queda condicionada a credenciales, requisitos y autorización económica.
8. **Seguridad y funcionamiento:** recorrer el flujo completo con ambas cuentas, intentar acceso no autorizado, verificar auditoría y comprobar respaldos.

## Información pendiente

- Correos de las dos personas autorizadas, sin solicitar contraseñas en el chat.
- Perfiles adicionales confirmados: se incluirán para identificar autores y responsables.
- Aprobación de esta propuesta y, posteriormente, de la habilitación de Cloud.
- Credenciales y autorizaciones de proveedores solo cuando se llegue a las conexiones oficiales.