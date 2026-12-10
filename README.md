# G0237 : Fog Forest 

## 1. Project Overview

Fog Forest is a 2D survival-horror navigation game set in an ancient forest covered by mysterious, changing fog. Players must explore forest paths, discover landmarks, collect lantern oil, avoid enemies and hazards, and reach the Sanctuary exit.

## 2. Game Stages

| Stage | Name | Difficulty |
|---|---|---|
| 1 | The Whispering Trail | Guided |
| 2 | The Sunken Weald | Intermediate |
| 3 | The Hollow Heart | Advanced |

## 3. Main Features

- Dynamic fog and visibility system.
- Ancient landmarks and echo guidance.
- Lantern flare and oil collection.
- Ward Switches and Spirit Gates.
- Enemies and environmental hazards.
- Health and time management.
- Score and star rewards.
- Three-stage progression.
- Responsive keyboard and touch controls.
- Automatic progress saving using Local Storage.

## 4. Game Controls

| Key | Action |
|---|---|
| W / ↑ | Move Up |
| S / ↓ | Move Down |
| A / ← | Move Left |
| D / → | Move Right |
| SPACE | Lantern Flare |
| P / ESC | Pause Game |

**Mobile:** Use the on-screen directional and flare controls.

## 5. Technologies Used

- HTML5
- CSS3
- JavaScript
- HTML5 Canvas
- Web Audio API
- Browser Local Storage

## 6. Project Structure

```text
G0237 - Fog Forest/
│
├── index.html
│
├── css/
│   ├── design-system.css
│   └── screens.css
│
├── js/
│   ├── constants.js
│   ├── state.js
│   ├── levels.js
│   ├── audio.js
│   ├── renderer.js
│   ├── engine.js
│   ├── ui.js
│   └── main.js
│
├── assets/
│   ├── images/
│   ├── audio/
│   └── icons/
│
└── README.md
```

## 7. How to Run

1. Download or clone the project.
2. Extract the project folder.
3. Open the folder in Visual Studio Code.
4. Run `index.html` using the Live Server extension.
5. The game will open in your browser.

## 8. Progress Saving

Player progress is automatically saved using browser Local Storage, including unlocked stages, best scores, completion status, stars, and audio preferences.

**Note:** Clearing browser site data may delete saved progress.

## 9. Project Information

| Category | Details |
|---|---|
| Project Name | Fog Forest |
| Project Code | G0237 |
| Game Type | 2D Survival-Horror |
| Number of Stages | 3 |
| Platform | Web Browser |
| Technologies | HTML, CSS, JavaScript |

---

*Explore the unknown. Follow the echoes. Survive the mist.*