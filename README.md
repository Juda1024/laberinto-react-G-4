# Laberinto — React

Videojuego de laberinto desarrollado con React y TypeScript como parte de la asignatura Desarrollo de Videojuegos de la Universidad de las Fuerzas Armadas ESPE.

## Descripción

El proyecto adapta los videojuegos originales de laberinto desarrollados en C# y Windows Forms, integrando el control manual, el reconocimiento de voz y dos estrategias de resolución automática en una aplicación web.

Se conserva la matriz original de 19 × 19 casillas y se utiliza una arquitectura modular que separa la lógica del videojuego de su interfaz gráfica.

## Modalidades

| Modalidad | Descripción |
|---|---|
| Manual | Movimiento mediante flechas, teclas WASD y botones direccionales. |
| Speech Recognition | Control mediante comandos de voz en español e inglés. |
| IA mano derecha | Resolución automática siguiendo la pared derecha. |
| IA mano izquierda | Resolución automática siguiendo la pared izquierda. |

## Características

- Laberinto de 19 × 19 casillas.
- Validación de movimientos, paredes y límites.
- Detección de llegada a la meta.
- Reconocimiento de voz bilingüe.
- Procesamiento de comandos consecutivos.
- Velocidad configurable de las inteligencias artificiales.
- Detección de ciclos.
- Cronómetro de tiempo efectivo.
- Contador de movimientos válidos.
- Visualización del camino recorrido.
- Luz de farol: solo se ve el entorno cercano del personaje y lo ya explorado.
- Pausa, continuación y reinicio de partidas.
- Interfaz adaptable a diferentes tamaños de pantalla.
- Pruebas unitarias y de integración.

## Tecnologías

- React.
- TypeScript.
- Vite.
- CSS3.
- Web Speech API.
- Vitest.
- React Testing Library.
- ESLint.
- Git y GitHub.

## Requisitos

- Node.js compatible con la versión de Vite del proyecto.
- npm.
- Navegador Microsoft Edge recomendado.
- Micrófono para la modalidad de reconocimiento de voz.

## Instalación

Clonar el repositorio:

```bash
git clone https://github.com/Juda1024/laberinto-react-G-4.git
cd laberinto-react-G-4
```

Instalar las dependencias:

```bash
npm ci
```

Iniciar el servidor de desarrollo:

```bash
npm run dev
```

Abrir la dirección indicada por Vite en el navegador.

## Reconocimiento de voz

Para utilizar esta modalidad:

1. Seleccionar Control por voz.
2. Elegir el idioma.
3. Iniciar la partida.
4. Activar el micrófono.
5. Conceder los permisos correspondientes.
6. Pronunciar los comandos de movimiento.

| Español | Inglés |
|---|---|
| Arriba | Up |
| Derecha | Right |
| Abajo | Down |
| Izquierda | Left |

El reconocimiento utiliza sesiones individuales con renovación automática para facilitar la recepción de comandos repetidos.

### Compatibilidad

Microsoft Edge es el navegador recomendado debido a que durante las pruebas manuales se comprobó el reconocimiento en español e inglés.

En el entorno de desarrollo evaluado, Google Chrome reconoció correctamente los comandos en español, pero presentó problemas para generar transcripciones en inglés. Esta limitación también se reprodujo mediante una prueba independiente de React.

La disponibilidad del reconocimiento depende del navegador, los permisos, el micrófono y el servicio de reconocimiento utilizado.

## Inteligencia artificial

Las estrategias automáticas utilizan reglas heurísticas de seguimiento de paredes.

### Mano derecha

Orden de prioridad:

1. Derecha.
2. Frente.
3. Izquierda.
4. Retroceso.

### Mano izquierda

Orden de prioridad:

1. Izquierda.
2. Frente.
3. Derecha.
4. Retroceso.

Ambas estrategias consideran la orientación actual del personaje y utilizan el mismo motor de validación de movimientos.

Estos algoritmos no garantizan encontrar la ruta mínima ni resolver cualquier configuración de laberinto.

## Arquitectura

La aplicación separa las responsabilidades en componentes visuales, lógica del videojuego, gestión del estado y funciones auxiliares.

```text
src/
├── components/
│   ├── ModePicker.tsx
│   ├── MazeBoard.tsx
│   ├── GameControls.tsx
│   ├── GameStats.tsx
│   └── GameResult.tsx
├── game/
│   ├── types.ts
│   ├── mazeMap.ts
│   ├── mazeLogic.ts
│   ├── wallFollower.ts
│   ├── rightHandAI.ts
│   ├── leftHandAI.ts
│   ├── voiceCommands.ts
│   ├── speechRecognition.ts
│   ├── gameState.ts
│   ├── useMazeGame.ts
│   └── archivos de pruebas
├── utils/
│   └── formatTime.ts
├── App.tsx
├── App.test.tsx
├── App.css
├── index.css
└── main.tsx
```

## Pruebas automatizadas

Ejecutar todas las pruebas:

```bash
npm test
```

Ejecutar pruebas en modo observación:

```bash
npm run test:watch
```

Verificar la calidad estática del código:

```bash
npm run lint
```

Generar la compilación de producción:

```bash
npm run build
```

Auditar las dependencias de producción:

```bash
npm audit --omit=dev
```

Las pruebas del reconocimiento de voz utilizan eventos simulados. La precisión del reconocimiento real debe verificarse manualmente mediante un micrófono y un navegador compatible.

## Desarrollo

El proyecto utiliza control de versiones mediante Git y un proceso incremental de implementación y validación.

La interfaz gráfica puede modificarse independientemente de los algoritmos y las reglas del videojuego.

## Créditos de arte

El tablero usa tiles de 16 × 16 px de dos packs CC0 de OpenGameArt:

- *Hedge Maze and Ice Palace Tiles* — Spring Spring.
- *Tiny Dungeon* — Kenney.

Tipografías Fraunces, Space Grotesk e IBM Plex Mono bajo SIL Open Font License.
Los detalles de licencia y las modificaciones aplicadas están en
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Información académica

- Universidad: Universidad de las Fuerzas Armadas ESPE.
- Asignatura: Desarrollo de Videojuegos.
- Grupo: 4.
- Implementación: React y TypeScript.

Proyecto desarrollado con fines académicos.