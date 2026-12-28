# ⚡ Doctor Circuit

### Your AI-powered electronics troubleshooting co-pilot.

Doctor Circuit is an AI-assisted electronics debugging platform designed to help students, makers, and Arduino enthusiasts understand and troubleshoot circuit problems.

Instead of looking at a circuit photograph alone, Doctor Circuit aims to combine circuit images, Arduino firmware, reported symptoms, and measurement evidence to provide more structured and reliable debugging guidance.

## 🎯 The Problem

Debugging electronics projects can be frustrating, especially for beginners. A circuit may look correct but still fail because of incorrect connections, firmware issues, component problems, or unexpected electrical behavior.

Existing debugging workflows often require users to manually search documentation, inspect code, and troubleshoot each component separately.

## 💡 The Solution

Doctor Circuit brings circuit inspection and firmware analysis into one guided troubleshooting workflow.

<table align="center">
  <tr>
    <td align="center">
      <img width="380" alt="Solution Step 1" src="<img width="1303" height="953" alt="Screenshot 2026-12-28 235257" src="https://github.com/user-attachments/assets/aec8b503-b595-4a1c-9bde-efef342590a5" />
" />
    </td>
    <td align="center">
      <img width="380" alt="Solution Step 2" src="<img width="389" height="856" alt="Screenshot 2026-12-28 235605" src="https://github.com/user-attachments/assets/d4306b8b-5170-4047-ab3c-5fbd744f525d" />
" />
    </td>
  </tr>
  <tr>
    <td align="center"><sub><b>Web View:</b> Full desktop experience</sub></td>
    <td align="center"><sub><b>Mobile View:</b> Fully responsive layout</sub></td>
  </tr>
</table>

Users can provide:
- A photograph of their physical circuit.
- Arduino source code.
- Symptoms or observed behavior.
- Electrical measurements when available.

The platform is designed to analyze this evidence and guide users toward understanding and fixing potential faults.

## ✨ Key Features

<img width="1904" height="955" alt="Screenshot 2026-12-28 235322" src="https://github.com/user-attachments/assets/81e0c197-a44a-454b-bee3-b6b455110d61" />
<img width="1900" height="959" alt="Screenshot 2026-12-28 235350" src="https://github.com/user-attachments/assets/dbfecf56-0763-4248-92a3-cd5498019eab" />
<img width="1908" height="959" alt="Screenshot 2026-12-28 235424" src="https://github.com/user-attachments/assets/986b76ad-ae21-4dc2-a2c2-3229f693b8bf" />
<img width="1903" height="957" alt="Screenshot 2026-12-28 235454" src="https://github.com/user-attachments/assets/70ea00e2-895e-4a81-8746-1b00841ed264" />

- **Circuit Image Input:** Upload or capture a photograph of an electronics circuit.
- **Arduino Code Editor:** Write, inspect, and edit Arduino firmware.
- **Diagnostic Workflow:** Combine visual evidence, firmware, symptoms, and measurements.
- **Guided Troubleshooting:** Present potential issues and actionable repair guidance.
- **Re-verification:** Allow users to submit updated evidence after attempting a repair.
- **Diagnostic Reports:** Organize findings for easier reference.

*Note: Doctor Circuit is actively under development. Some diagnostic capabilities and integrations are still being implemented.*

## 🧠 Electrical Honesty

A photograph cannot establish every electrical fact.

Doctor Circuit is designed around an important principle: it should distinguish between visible observations, inferred connections, and verified electrical measurements.

For example, visual inspection alone cannot confirm electrical continuity, voltage, or whether a component is functioning correctly. Additional measurements may be required.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| React 19 | User interface |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Tailwind CSS | Styling |
| CodeMirror | Arduino code editing |
| Radix UI | Interface components |
| Motion | UI animations |
| jsPDF | Report generation |

### Planned AI Infrastructure

- Google Gemma for diagnostic reasoning.
- Cloudflare Workers for backend execution.
- Cloudflare D1 and R2 for application data and file storage.

These integrations are part of the planned architecture and should not be considered fully deployed features.

## 🚀 Getting Started

### Prerequisites
- Node.js
- npm

### Installation

```bash
git clone https://github.com/rajputpranav611-byte/Doctor-Circuit.git

cd Doctor-Circuit

npm install
```

### Run locally

```bash
npm run dev
```

Open the local URL displayed by Vite in your terminal.

### Build for production

```bash
npm run build
```

### Type checking

```bash
npm run lint
```

## 🗺️ Development Roadmap

- [x] Initial frontend application
- [x] Arduino code editor integration
- [x] Diagnostic interface and prototype workflow
- [ ] Production diagnostic backend
- [ ] Gemma-powered diagnostic integration
- [ ] Evidence-grounded circuit analysis
- [ ] Improved repair verification
- [ ] Persistent diagnostic history
- [ ] Production deployment

## 🔬 Project Philosophy

Doctor Circuit aims to make electronics debugging more understandable, evidence-driven, and accessible.

The goal isn't simply to generate an AI answer. It's to help users understand why a circuit might fail, what evidence supports a diagnosis, and how to verify a repair.

## 👨‍💻 Creator

**Pranav Baria**

Computer Science & Engineering Student  
AI | Machine Learning | Full-Stack Development

## 📌 Project Status

Active development. Contributions, feedback, and suggestions are welcome.
