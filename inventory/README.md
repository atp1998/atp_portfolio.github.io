# Stockwise | AI-assisted Inventory Management
**Portfolio prototype · Aung Thu Phyo · AI-assisted development with ChatGPT**

Stockwise demonstrates a practical internal business tool for small inventory teams. It replaces manual stock lookups with a searchable catalog, stock movement tracking, and decision-support insights. The project uses synthetic sample data only.

## Demonstration
Open `index.html` in a browser, or run the local server below. The static version is designed to work on GitHub Pages without a backend or API key; it stores records in the browser's localStorage.

### Features
- Dashboard: total SKUs, units, inventory value (KRW), low-stock alerts and category breakdown.
- Product catalog: add, edit, delete, search and filter; unique SKU validation.
- Stock movements: stock in/out, reason, timestamp, validation against negative stock and history.
- Product image attachment: compressed local thumbnail; optional Gemini name/category suggestion.
- CSV export; formula-like cells are escaped.
- Assistant: offline deterministic advice using live catalog totals, product lookup and a suggested restock target of twice the reorder point. Local Gemini integration supports open-ended questions and image suggestions; results need human review.

## Start the demo (no npm or pip install needed)
```bash
cd inventory
python3 server.py
```
Open http://127.0.0.1:8000. The server listens on localhost only. To use the web-only demo, open index.html directly, although localStorage support for file URLs varies by browser.

### Optional live Gemini integration
Get your own key from https://aistudio.google.com/apikey and configure it in a local shell. Do not commit it or paste it into the frontend. API quotas, costs and model availability depend on your Google account. The default model is configurable.

```bash
cd inventory
read -s "GEMINI_API_KEY?Gemini key: " # macOS zsh
export GEMINI_API_KEY
export GEMINI_MODEL=gemini-2.5-flash
python3 server.py
```
For Bash, use `read -rs -p "Gemini key: " GEMINI_API_KEY` instead; then export it. No secret is sent to the browser. When Gemini is configured, the assistant sends catalog fields and the question to Google; image recognition sends the selected picture. Use only synthetic data or data you are authorized to share. If the API is unavailable, text questions fall back to rule-based insights.

## Architecture
```mermaid
flowchart TD
  U[User] --> UI[HTML / CSS / JavaScript dashboard]
  UI --> V[Product and quantity validation]
  V --> L[(Browser localStorage)]
  L --> K[Dashboard totals and stock alerts]
  UI --> D[Offline inventory rules]
  UI -->|Optional local API| P[Python HTTP server]
  P -->|Server-side key| G[Gemini text and vision]
  G -->|Suggestions only| UI
```
No model response directly mutates inventory; users review and save changes manually.

## Testing
```bash
node --check app.js
node test_logic.js
python3 -m py_compile server.py
```
An optional browser smoke test is included in test_app.py. To run it: `python3 -m pip install playwright`, `python3 -m playwright install chromium`, then `python3 test_app.py`. Use CHROME_PATH for a separately installed Chromium binary. The browser test covers CRUD, search, stock validation, persistence, export, assistant, history and mobile width.

## Limitations
This is a single-user portfolio prototype, not a production ERP. Data is stored per browser and can be lost when browser storage is cleared; it is not synchronized between devices. No authentication, server database, access controls or concurrent-user handling. The offline assistant is rule-based, not an LLM. Gemini needs a valid user-provided API key and network access; no live API call was made during development validation. Restock suggestions are heuristics, not demand forecasts. No purchases are placed automatically.

## Interview explanation (Korean)
AI 코딩 도구를 활용해 사내 재고 관리 웹 애플리케이션의 프로토타입을 구현했습니다. 상품 등록·수정·삭제, 입출고 이력, 재고 부족 알림, CSV 내보내기 기능을 제공합니다. 또한 현재 재고 데이터를 기반으로 재입고 대상과 재고 가치를 확인할 수 있습니다. Gemini API를 연결하면 자연어 질의와 상품 이미지 기반의 상품 정보 추천 기능을 사용할 수 있습니다. 실제 재고 변경은 사용자 확인을 거치도록 설계했습니다. 현재는 브라우저 저장소를 사용하는 데모이며, 향후 데이터베이스와 사용자 인증 기능을 추가할 수 있습니다.

**Development disclosure:** The implementation and documentation were generated with AI assistance. Review, run, and understand the source before presenting this project.
