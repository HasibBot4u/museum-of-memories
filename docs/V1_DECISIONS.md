# V1 Confirmed Decisions

This document records the locked functional and architectural requirements for Version 1 of The Museum of Memories. Changes to these decisions should be deliberately reviewed and updated here before implementation.

## 1. Museum Structure

- **Ground Floor (Group Gallery):** Contains **exactly 100 fixed media slots**.
- **Individual Friend Floors:** Each individual Friend Floor contains **exactly 20 fixed media slots**.
- **Stable Slot Identity:** Every slot has a stable, persistent `SlotId` and a predefined 3D world position in the future scene.
- **Empty Slots:** Empty slots remain physically visible in the 3D museum as empty frames.
- **No Dynamic Capacity in V1:** Slot capacity is fixed at compile/schema design time for V1. Dynamic slot capacity expansion is explicitly out of scope for V1.

## 2. Story Mode

- **Input:** Character movement follows controlled vertical scroll input.
- **Speed Control:** Scroll progression enforces a maximum movement speed.
- **Stopping Behaviour:** Both the Character and the Story Timeline stop when scroll input stops.
- **Inspection While Paused:** Camera inspection is available while Story Mode is paused.
- **Eligible Stops Only:** The Character visits **only** media slots that are published, active, and available.
- **Empty Slot Handling:** Empty slots are **not** Story stopping points.
- **Ending & Reset:** Story Mode ends by returning the Character outside to the original starting composition, then resets cleanly.

## 3. Free Mode

- **Movement Control:** A virtual joystick controls Character movement.
- **Camera Control:** A separate touch-drag control rotates the Camera.
- **Empty Frame Access:** Empty frames can be physically approached and inspected in Free Mode.
- **Collision & Walkable Bounds:** Physical movement must respect collision geometry and defined walkable areas.
- **No Teleportation:** Movement is continuous and physical; teleportation is not allowed in Free Mode.

## 4. Mode Transition (Story → Free)

- Transitioning from Story Mode to Free Mode must **preserve**:
  1. Current 3D world position
  2. Current Floor
  3. Character orientation
  4. Camera state
  5. Relevant door state
- Transitioning does **not** restart or reset the experience.

## 5. Administration & Google Drive Media Model

- **Admin Panel:** The Admin Panel is the central management interface for museum content, slots, floors, visibility, and roles.
- **Storage Separation:**
  - **Google Drive** stores the actual physical photo and video files.
  - **Supabase (PostgreSQL)** stores Museum metadata, floor/slot assignments, publication state, roles, and permissions.
- **Import Flow:** V1 uses a dedicated **Museum Library** and **Google Picker-based import** with narrow Drive authorization scopes (least-privilege access).
- **Distinct Identifiers:** The following identifiers must always remain distinct types and separate database columns/fields:
  - **File ID (`DriveFileId`):** Identifier of the physical file inside Google Drive.
  - **Media ID (`MediaId`):** Museum record identifier for an imported photo or video asset and its metadata.
  - **Slot ID (`SlotId`):** Stable spatial identifier for a fixed gallery frame position.
  - **Floor ID (`FloorId`):** Identifier for the Ground Floor or an individual Friend Floor.

## 6. Frontend Visual Restraint (Phase 1)

- Phase 1 intentionally makes **no permanent decisions** regarding palace architecture, colour palette, lighting mood, or interior materials. Those decisions belong to the 3D Museum Engine phase.
- The Phase 1 landing screen uses only a neutral, restrained layout with no personal media, no friend names, and no placeholder controls implying unbuilt features already work.
