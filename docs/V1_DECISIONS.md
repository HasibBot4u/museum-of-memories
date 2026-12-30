# V1 Confirmed Decisions

This document records the locked functional and architectural requirements for Version 1 of The Museum of Memories. Changes to these decisions should be deliberately reviewed and updated here before implementation.

## 1. Museum Structure

- **Ground Floor (Group Gallery):** Contains **exactly 100 fixed media slots** (`slot-001` through `slot-100`).
- **Individual Friend Floors:** Each individual Friend Floor contains **exactly 20 fixed media slots** (`slot-001` through `slot-020`).
- **Stable Slot Identity:** Every slot has a stable, persistent `SlotId` bound to its `FloorId` and a predefined 3D world position in the future scene.
- **Opaque Floor Identity:** A Friend Floor's `FloorId` is an opaque identifier and must **never** depend on its visible floor number or `display_order`. Moving a Friend Floor between display positions (for example, position 2 → position 3) must not change its `FloorId` or any of its `SlotId`s.
- **Empty Slots:** Empty slots remain physically visible in the 3D museum as empty frames.
- **No Dynamic Capacity in V1:** Slot capacity is fixed at 100 / 20 for V1. Dynamic slot capacity expansion is explicitly out of scope for V1.

## 2. Story Mode

- **Input & Timeline:** Character movement follows controlled vertical scroll input driving a deterministic Story Timeline. Native browser smooth-scroll animation is **not** used as the Story Mode animation engine.
- **Speed Control:** Scroll progression enforces a maximum movement speed.
- **Stopping Behaviour:** Both the Character and the Story Timeline stop when scroll input stops.
- **Inspection While Paused:** Camera inspection is available while Story Mode is paused.
- **Eligible Stops Only:** The Character visits **only** media that is published, active, and available.
- **Empty Frame & Blank Floor Handling:** Empty frames are **not** Story stopping points and remain visible. A Floor with no eligible media is traversed without stopping at blank frames.
- **Ending & Reset:** After the last Floor, Story Mode returns the Character outside to the original starting composition and resets cleanly.

## 3. Free Mode

- **Movement Control:** A virtual joystick controls Character movement.
- **Camera Control:** An independent touch-drag control rotates the Camera.
- **Empty Frame Access:** Empty frames can be physically approached and inspected in Free Mode.
- **Collision & Walkable Bounds:** Physical movement must respect collision geometry and defined walkable areas.
- **No Teleportation:** Movement is continuous and physical; teleportation is not allowed in Free Mode.

## 4. Bidirectional Mode Transitions

### Story → Free
- Preserve the exact current 3D world position.
- Preserve the current Floor.
- Preserve Character orientation.
- Preserve Camera state.
- Preserve relevant Door state.
- Do **not** restart or reset the experience.

### Free → Story
- Preserve the current world position initially.
- If the Character is outside the authored Story route, move through the physical walkable path to the nearest valid future Story waypoint.
- **No teleportation.**
- Resume from the appropriate next unvisited published media.

## 5. Administration & Google Drive Media Model

- **Admin Panel:** The Admin Panel is the central management interface for museum content, slots, floors, visibility, and roles (Phase 4).
- **Storage Separation:**
  - **Google Drive** stores the actual physical photo and video files.
  - **Supabase (PostgreSQL)** stores Museum metadata, floor/slot assignments, publication state, roles, and permissions.
- **Import Flow:** V1 uses a dedicated **Museum Library** and **Google Picker-based import** with narrow Drive authorization scopes (least-privilege access).
- **Distinct Identifiers:** All six identifiers must remain distinct branded types and separate database columns/fields:
  - **`FloorId`:** Opaque stable identifier for the Ground Floor or an individual Friend Floor (independent of `display_order`).
  - **`FriendId`:** Identifier for an individual friend record in Supabase (distinct from `FloorId`).
  - **`SlotId`:** Stable spatial identifier for a fixed frame position bound to a `FloorId` (capacity-validated: `001–100` Ground, `001–020` Friend).
  - **`MediaId`:** Museum record identifier for an imported photo or video asset and its metadata.
  - **`DriveFileId`:** Identifier of the physical file inside Google Drive.
  - **`DriveAccountId`:** Identifier of the Google Drive account owning or authorizing the Museum Library.

## 6. Deployment & Visual Restraint (Phase 1)

- **Production Host:** One Cloudflare Worker deployment serving Static Assets now and the future backend API later (`https://museum-of-memories.mdhosainp414.workers.dev`). Do not migrate to Cloudflare Pages.
- **Visual Restraint:** Phase 1 intentionally makes **no permanent decisions** regarding palace architecture, colour palette, lighting mood, or interior materials. Those decisions belong to Phase 2.
- **No Placeholder Content:** No personal photos, private videos, real friend names, copyrighted assets, or fake controls implying unbuilt features already work.
