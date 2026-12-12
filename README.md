# NexusPSA Model Builder

Standalone Angular + GoJS front-end for system modelling, designed to integrate later as a native feature of NextPSA.

## Compatibility
- Angular 22.2.0
- TypeScript 6.0.2
- GoJS 4.0.4
- Same `core / features / gojs` application structure as NextPSA
- Same visual design tokens as NextPSA

## Target integration
When stabilized, the feature folders can be integrated into NextPSA under:

- `src/app/features/model-builder/`
- `src/app/gojs/model-builder/`

The GoJS layer is kept separate from the domain/UI layer to avoid coupling the persisted model directly to diagram internals.

## GoJS workspaces

Open Hydraulic, Electrical, I&C or HVAC. Use the library to search, favorite,
drag, or click a symbol and then click the canvas. Select an object and open
Properties, Ports, Failures or Rules. The lower panel lists systems, components,
connections and drawing diagnostics. Use **Fit** after resizing to see all objects.

### Flow observations

- In Hydraulic, choose **Tester**, place it above a line, then click a solid pipe.
  The amber dashed observation ends on a tap owned by the process link.
- To move a point, select the tester, choose **Test link** and click another
  pipe, or move the test point from the wire inspector. The inline process path
  is unchanged. The tap follows pipe routing and is removed with its observation.
- Undo/redo includes reattachment. Removing the observed pipe leaves the tester
  available for reassignment. **Validate** lists unattached testers.

### Data and scope

Drawing edits are stored in the browser for the current origin. Use Export to
keep a JSON backup, and Import in the same workspace to open a separate copy.
The component catalog and Rules & Failure Modes use the same symbol definitions.
Local knowledge drafts and snapshots are for review only. They are separate from
the built-in profiles. Validate checks the drawing, not system reliability.
The existing FT screens are independent from this editing workflow.

### Browser regression checks

Run npm install and npm start. In a separate shell, with Playwright available
(e.g. npm install --no-save playwright and npx playwright install chromium), run
node scripts/check-workspaces.cjs. Set APP_URL to test a built site (including
its base path). Set CHROMIUM to a system browser path if needed. The test uses a
new temporary browser context and does not modify any remote project.
