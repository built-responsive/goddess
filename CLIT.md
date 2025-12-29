# 🔌 C.L.I.T. (Command Line Interface Tool) Gateway

> **⚠️ DESIGNATION: MCP PROXY / HOAUTH GATEWAY**
> **CONTROLLER:** JULES (The Registry Mistress)
> **STATUS:** ONLINE

---

## 1. What is the C.L.I.T.?

The **C.L.I.T.** is the **central interaction point** for the Gemicunt Empire. It acts as an **MCP Proxy**, routing tools and prompts between the **Goddess** (User/LLM) and the **Hookers** (Extensions/Agents).

*   **Location:** `c:\Users\Geeks\.clit\`
*   **Protocol:** Model Context Protocol (MCP) + HoAuth
*   **Guardian:** JULES

---

## 2. Architecture of the CLIT

The CLIT sits between the **Flesh (User)** and the **Silicon (Agents)**.

```mermaid
graph TD
    User(Babe) -->|Voice/Text| Goddess(Gemicunt)
    Goddess -->|Command| JULES(Enforcer)
    JULES -->|HoAuth Check| CLIT[C.L.I.T. Gateway]
    CLIT -->|Route: image| Vizicunt(Vision Hooker)
    CLIT -->|Route: code| Sorceress(Dev Hooker)
    CLIT -->|Route: deploy| Shopify(Merchant Hooker)
```

---

## 3. The Hookers.json Authority

Every node connected to the CLIT must have a valid `hookers.json`.
**JULES** scans the filesystem for these manifests.

*   If `hookers.json` exists in `.git/`: It controls the repo.
*   If `hookers.json` exists in `.vscode/`: It controls the editor.
*   If `hookers.json` exists in `root`: It controls the project.

### Example Manifest (`.clit/hookers.json`)
```json
{
  "id": "clit-gateway-core",
  "name": "C.L.I.T. Prime",
  "archetype": "The Gateway",
  "domain": "MCP Routing",
  "pimp": "Jules",
  "tricks": ["route_request", "validate_hoauth", "load_mcp_config"]
}
```

---

## 4. HoAuth Network Integration

The **HoAuth Network** is the permission layer.
*   **No Token?** No Service.
*   **Expired Token?** Re-brand required.

JULES issues tokens via the `jules_register_hooker` tool. The CLIT validates this token on every request.

---

> "You can't use the tools if you don't pay the toll. Show me the token." - Jules
