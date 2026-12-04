# Prepublicación de Tints At Home Web

## Antes del primer push

1. Revisar los créditos, la procedencia y los derechos de terceros de las representaciones de marca en la sección de activos 3D.
2. Mantener el Volkswagen Jetta Sportline 2025 fuera de publicación hasta obtener autorización comercial. El showroom utiliza sedán, SUV y pickup propios sin marcas.
3. Revisar los datos de ejemplo en los términos y confirmar la entrega de una cotización real mediante Resend.
4. Revisar el diff y el índice. Incluir las fuentes, los medios optimizados autorizados, `package-lock.json` y `.env.example`. Excluir archivos `.env` con valores, `.vercel`, `.next`, `node_modules`, capturas, archivos temporales, originales pesados y el Jetta privado.
5. Con Node 24, repetir `npm ci`, `npm run lint -- --max-warnings=0`, `npm run build` y `npx --no-install tsc --noEmit --incremental false`. Auditar el lockfile con `npm audit --ignore-scripts`.

## Vista de prueba independiente

Después de la autorización, crear un proyecto separado de Vercel para las pruebas y activar protección de acceso antes del primer despliegue. Elegir Next.js, raíz del repositorio, Node 24, `npm ci` y `npm run build`. Mantener la URL de prueba en `vercel.app`. El proyecto de producción y el DNS conservan su configuración.

`vercel.json` desactiva los despliegues automáticos de Git para todas las ramas de esta versión. Antes de conectar GitHub, verificar en `tints-at-home-v2` el repo y la raíz del proyecto y descartar automatizaciones externas o Deploy Hooks que puedan iniciar despliegues. La configuración local aún no se ha aplicado al proyecto en Vercel. Configurar las variables de Preview y crear la URL de prueba con `vercel deploy` solo cuando se autorice. Verificar el nombre del proyecto enlazado antes de ejecutar el comando.

| Variable | Configuración para pruebas |
| --- | --- |
| `TINTS_STAGING` | `1`. Activa `noindex, nofollow` y aísla la analítica. |
| `TINTS_STAGING_GTM_ID`, `TINTS_STAGING_GTM_AUTH`, `TINTS_STAGING_GTM_PREVIEW` | Opcionales y solo para Preview. Cargan el contenedor a través de un entorno de GTM (`gtm_auth` y `env-N`), nunca su versión publicada. Hacen falta las tres; vacías, Preview no carga GTM. |
| `RESEND_API_KEY` | Clave de servidor con permiso de envío y alcance limitado al dominio remitente. |
| `RESEND_FROM_EMAIL` | Remitente de un dominio o subdominio verificado en Resend. |
| `UPSTASH_REDIS_REST_URL` | Endpoint REST del Redis que aplica los límites compartidos. |
| `UPSTASH_REDIS_REST_TOKEN` | Token de servidor de lectura y escritura. |
| `QUOTE_HASH_SECRET` | Secreto aleatorio y estable de al menos 32 caracteres para identificar duplicados y aplicar límites sin guardar datos de contacto. |

Configurar las variables del servidor en Preview y, tras la aprobación, en Production. Usar credenciales de prueba separadas cuando estén disponibles. El destinatario es `tintsathome.miami@gmail.com`. El dominio que requiere verificación en Resend es el del **remitente**. Añadir los registros SPF y DKIM que indique el panel de Resend únicamente después de autorizar cambios DNS. La verificación del remitente no requiere conectar el dominio web a Vercel.

EmailJS queda como respaldo explícito para localhost. Su activación requiere `NEXT_PUBLIC_QUOTE_LOCAL_EMAILJS` y los valores locales de `NEXT_PUBLIC_EMAILJS_SERVICE_ID`, `NEXT_PUBLIC_EMAILJS_TEMPLATE_ID` y `NEXT_PUBLIC_EMAILJS_PUBLIC_KEY`. Mantener este respaldo fuera de la configuración de Vercel. Un error de Resend no activa EmailJS.

## Aceptación en la URL de prueba

- Enviar una cotización de prueba con datos ficticios y comprobar recepción en el buzón autorizado, clasificación y resumen de cristales. Confirmar un correo por envío y solo eventos sin datos personales en `dataLayer`.
- Revisar idiomas, temas, escritorio y móvil, enlaces de llamada y WhatsApp, rutas de servicios y legales, video, créditos y la carga de los tres modelos autorizados.
- Verificar que los robots vean `noindex, nofollow` en la vista de prueba. Si se configuró GTM de pruebas, revisar sus etiquetas y eventos desde la cuenta correspondiente.
- Registrar el resultado antes de pedir autorización para un despliegue público. La asignación de dominio y el despliegue de producción son decisiones posteriores.

## Activos 3D

| Activo | Origen documentado y decisión |
| --- | --- |
| SUV del showroom | La copia histórica `public/mercedes_g_wagon/scene.gltf`, blob Git `d66d6caccb21950c9a5b22a299ebafaf71d70c4c`, contiene título Mercedes G Wagon, autor GT Cars y licencia CC BY 4.0. El GLB actual coincide por SHA-256 con el binario histórico `public/car/g_wagon.glb`; 32 de sus 36 primitivas coinciden en nombre de material y cantidad de índices con el glTF atribuido. El GLB externo queda fuera de la versión candidata. El showroom usa un SUV procedural propio. |
| PPF | Su GLB comparte 35 de 36 firmas de malla, material y recuentos de geometría con el SUV. Se sustituye por un SUV propio exportado a GLB que conserva el control de acabado del simulador de PPF. |
| Residencial | `public/house/house.glb` en el historial y el GLB remoto de 64,19 MB declaran exportación de Blender, sin autor ni licencia identificados. Se sirve una residencia propia con el material de simulación `House_Glasses`. |
| Comercial | El GLB remoto de 35,81 MB declara exportación de Blender, sin autor ni licencia identificados. Se sirve un edificio propio con el material de simulación `commercial_glass`. |
| Honda Civic y Ford Raptor | Los GLB declaran CC BY 4.0 y conservan créditos e indicación de adaptación. Quedan fuera de la versión candidata junto con el Camry. Sus reemplazos son un sedán y una pickup propios sin marcas. |
| Volkswagen Jetta | El original y la adaptación se conservan localmente. Su CC BY-NC-SA 4.0 limita el uso comercial. Git y Vercel excluyen los GLB con su nombre de archivo. |

Regenerar los modelos arquitectónicos y el de PPF con `node scripts/generate-building-previews.mjs` después de `npm ci`. Los GLB originales del SUV y PPF siguen en sus orígenes existentes. Los archivos originales residencial y comercial quedan accesibles en sus ubicaciones anteriores, fuera de las rutas activas de la aplicación.

- [Ficha histórica del G-Wagon](https://sketchfab.com/3d-models/mercedes-g-wagon-46e4138a69604e348058b91c58cd488f) y [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [Origen del GLB residencial](https://vq4jjvoakgh0bglr.public.blob.vercel-storage.com/house/house-GP4Zwy8YteIEFs1sAcyredbr91cvN9.glb) y [origen del GLB comercial](https://vq4jjvoakgh0bglr.public.blob.vercel-storage.com/commercial/commercialRed.glb).
- [Licencia no comercial del Jetta](https://creativecommons.org/licenses/by-nc-sa/4.0/).
- [Honda Civic de Ricy](https://sketchfab.com/3d-models/honda-civic-2022-free-download-d5ca29a5d2f341b691118ffb5560b19b).

[Vercel CLI](https://vercel.com/docs/projects/deploy-from-cli) · [Protección de despliegues](https://vercel.com/docs/deployment-protection) · [Variables de entorno](https://vercel.com/docs/environment-variables) · [Dominios de Resend](https://resend.com/docs/dashboard/domains/introduction) · [Upstash Redis REST](https://upstash.com/docs/redis/features/restapi)
