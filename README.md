# CRM 300 ARGENTINA

CRM privado de Formato y Ventas para una consultora de franquicias. React 19, TanStack Start, TypeScript, Tailwind v4 y Lovable Cloud.

## Acceso y seguridad

Las dos personas autorizadas tienen cuentas individuales y perfiles. Administrador e invitado comparten exactamente los mismos permisos operativos; las etiquetas no habilitan administración de credenciales ni autoasignación de roles.

El registro público está deshabilitado. `authorized_users` tiene dos posiciones posibles y ninguna escritura desde el navegador; `user_roles` también es de solo lectura para las cuentas. Los datos de negocio requieren autorización en las funciones del servidor y en las políticas de base de datos.

Las invitaciones se envían con enlaces oficiales para definir una contraseña, sin compartir claves. La pantalla `/reset-password` maneja recuperación e invitación; para cambios durante una sesión normal se solicita la contraseña actual. Al publicar, comprobar que los enlaces de correo regresen al dominio definitivo y que dicho dominio esté permitido en la configuración de acceso.

Las políticas no exponen registros al acceso anónimo. Los adjuntos están en un contenedor privado y se abren mediante enlaces autorizados temporales. Los secretos nunca se guardan en el navegador ni en el repositorio. `.env` contiene únicamente la configuración pública generada del cliente.

## Organización

- `src/routes/`: acceso público y pantallas protegidas bajo `_authenticated`.
- `src/components/crm/`: navegación, panel, fichas, formularios y operaciones de cada área.
- `src/lib/crm/model.ts`: campos, tipos y reglas compartidas.
- `src/lib/crm/crm.functions.ts`: funciones validadas y protegidas del servidor.
- `src/lib/crm/files.ts`: importación y exportación de hojas; las bibliotecas Excel se cargan al usarlas.
- `src/lib/crm/channels.server.ts`: contrato de futuras conexiones oficiales. Ningún canal está conectado.
- `drizzle/migrations/`: historial administrado de cambios de base de datos; nuevas modificaciones mediante las herramientas de Lovable, no edición manual.
- `src/test/`: pruebas conservadas de autorización, etapas, aislamiento de fichas e importación segura.

Los atributos opcionales de cada ficha se almacenan en `details`; las personas de contacto, conversaciones, mensajes, notas, comentarios, tareas y reuniones son entidades relacionadas. Una marca conserva su única ficha en Formato y Ventas. La relación marca–inversor es muchos a muchos.

## Funciones operativas

Crear, consultar, editar y eliminar marcas e inversores; filtrar por nombre, estado y provincia, y en marcas por rubro, sucursales propias y fechas del primer contacto. Contactos, tareas y reuniones se crean desde la ficha o la agenda correspondiente. Las etapas se administran desde Configuración; no se puede eliminar una etapa con fichas asociadas y los cambios de nombre actualizan las fichas.

Los mensajes son **registros manuales**, no envíos externos. Cada canal conserva su historial por ficha y siempre se muestra pendiente de configuración. Las notas internas son independientes y tienen comentarios y versiones consultables. Cada modificación de registros operativos y perfiles queda auditada desde la base de datos con autor y hora.

Los recordatorios se derivan de fechas de tareas y se muestran dentro de la aplicación; no hay correos, notificaciones externas ni trabajos periódicos activos. Los indicadores usan conteos completos de la base de datos, independientemente de las páginas de los listados.

## Importación y exportación

Se admiten CSV con encabezados y Excel `.xlsx`. Fechas de importación: `AAAA-MM-DD`; cantidades y capital: números sin símbolos de moneda. La vista previa permite asignar columnas, comprobar errores y elegir omitir o actualizar fichas con el mismo nombre. Lotes de hasta 2.000 filas; cada lote se guarda de forma transaccional. Los duplicados se comparan por nombre sin distinguir mayúsculas ni espacios exteriores.

El exportador de marcas/inversores descarga todas las páginas del filtro actual, en CSV o Excel, incluyendo estado e ID. Los valores que pudieran ejecutarse como fórmulas de hoja de cálculo se neutralizan.

## Procedimiento de respaldo periódico

1. Abrir Configuración y seleccionar **Descargar respaldo completo**.
2. Esperar la descarga del ZIP. Incluye archivos JSON por tabla, historial completo, notas, conversaciones y adjuntos actuales, con sus identificadores y relaciones.
3. Conservar el ZIP en un almacenamiento privado externo, con fecha. Hacerlo semanalmente y antes de importaciones grandes o cambios importantes. No existe un trabajo automático que sustituya esta operación.
4. Verificar que el ZIP abra y contenga `respaldo.json`, `datos/brands.json`, `datos/investors.json`, `datos/notes.json`, `datos/messages.json`, `datos/audit_logs.json` y la carpeta de adjuntos cuando corresponda.
5. Para una recuperación de datos, trabajar primero en una copia aislada. Importar respetando IDs y dependencias: perfiles/roles/autorizaciones, etapas, marcas/inversores, relaciones/contactos/conversaciones, notas raíz/comentarios, mensajes, tareas/reuniones y auditoría. Los IDs de acceso deben corresponder a identidades existentes; el respaldo no contiene contraseñas ni crea cuentas por sí solo. Restaurar adjuntos en las rutas originales. Comparar conteos y abrir fichas antes de reemplazar información de producción. Esta restauración administrativa no es una función de importación automática del CRM.

## Integraciones pendientes y costos

Gmail, Instagram Messaging y WhatsApp Business están desconectados. Antes de implementar un adaptador se necesitan credenciales oficiales, permisos correspondientes y autorización de cualquier costo. Los webhooks futuros deberán verificar al proveedor antes de cualquier escritura. No hay IA, servicios pagos de mensajería ni recargas configuradas por la aplicación.

Lovable Cloud tiene un cupo de uso gratuito y consumo de créditos por encima de ese cupo: no se garantiza costo cero permanente. Supervisar el consumo del alojamiento y no autorizar recargas o planes pagos sin decisión de la propietaria.

## Desarrollo y pruebas

```sh
bun install
bun run dev
bunx vitest run src/test/crm-rules.test.ts src/test/app-routing.test.tsx
```

Se verificaron en el navegador las operaciones principales con las dos cuentas: persistencia tras recarga, edición cruzada, notas versionadas, comentarios, mensajes manuales, aislamiento por canal, vínculos, tareas, calendario, importación y exportación, respaldo, acceso móvil y cierre de sesión. Los registros técnicos de verificación se eliminan al finalizar y su rastro permanece en auditoría. La entrega y apertura de los enlaces de invitación/recuperación debe confirmarse con las personas destinatarias; no se afirma una conexión de correo externa ni restauración automática verificada.
