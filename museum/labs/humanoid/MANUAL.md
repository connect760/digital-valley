# Digital Valley H1 — learner's engineering manual

Digital Valley H1 is an original virtual humanoid design platform for education
and supervised research. The goal is to explore industry-specific robots, not
to assert that this version is a finished physical product. Version 1.0.

## 1. Choose an industry
Choose one of the ten example industries or Custom Industry. Specify a safe
civilian task. The examples are learning workcells, not independently validated
industrial automation capabilities. The long-term vision is support for 1,000
industries.

## 2. Assemble your Digital Bricks
Select Body, Hand, Perception, Power, Intelligence and Finish modules, and a
virtual height. These choices configure the original educational design parameters and learning task.
The appearance is a textured GLB adapted from CC0 assets by Mint, with a fictional adult portrait with white hair with golden irises, champagne-gold and ivory recolored armor, and original embossed DV heraldic crest. Choose Face & DV crest or one of 13 body inspection views in the explorer. Close-ups depict the actual exterior mesh; human-eye interior anatomy and proposed robotics equivalents are explanatory references, not modeled components. Only display
height changes in the WebGL viewer; other module choices describe the
configuration and do not automatically alter the appearance mesh. The
intelligence brick changes simulation behavior, not a pretrained AI model.
The separate two-joint workcell is the motion-learning system.

## 3. Train inside the workcell
The shoulder and elbow controller use a two-link planar kinematic model. Link
lengths scale with virtual robot height. Set a target in centimetres and adjust
the angles, or use Plan reach. The deterministic planner searches bounded joint
angles and measures the Euclidean distance between the target and end point.
The learning criterion is within 2.5 cm in this educational simulation.

Run industry task executes a virtual reach/transfer or inspection sequence. An
object follows the end point during the transfer; this is not rigid-body
contact, dynamics, real force control or computer vision. Record successful
demonstrations. Run learned policy uses the nearest recorded observation for
the same industry and virtual height. Compare the outcome with the planner.
If it fails, collect more varied demonstrations.

## 4. Download and study
Download H1 project creates an offline ZIP containing:
- project.json: industry, selected bricks, part geometry, training examples and a Genie project prompt;
- DV-H1-visual.glb: textured static visual study model; configuration.json and ASSET-NOTICE.txt;
- design.mjs: original parametric geometry, configuration and reach-planning source;
- mesh.mjs: geometry export and ZIP implementation;
- recolor_visual.py and adapt_visual.py: reproducible material remap and Blender adaptation scripts;
- detail_visual.py: apply original precision seams, fastener relief, joint housing details and swept crest trim to a copy of the adapted GLB; optionally render the full model and native 4K product study;
- inspection.json and inspection.mjs: actual-model camera inspection catalog;
- training.json: virtual observations, actions and outcome records;
- GENIE-PROJECT-BRIEF.txt, MANUAL.md, REFERENCES.md and LICENSE.txt.

The GLB includes the adapted CC0 appearance asset with additional original visual detailing, not a rigged controller model. The mechanical relief is an exterior study, not a functional bearing or actuator. The 4K product render depicts this actual GLB geometry.
The GLB can be inspected in a compatible 3D editor. To make a small study
mock-up, inspect the mesh, scale the geometry, isolate the desired part, check
watertightness and wall thickness in a slicer, and print a display test piece
under appropriate supervision. Do not treat the meshes as load-bearing parts
or assemble a powered full-size robot directly from these files.

The source modules use standard JavaScript syntax: import design.mjs and
mesh.mjs into your own ES module environment. No paid API is needed to reproduce
the parametric geometry and educational planner.

## 5. From virtual design to physical engineering
This step remains a separate supervised engineering project. Start with a
low-energy, non-powered mock-up to check geometry and ergonomics. A qualified
team must develop mechanical CAD with tolerances, real component selections,
electrical design, firmware, protective systems, risk assessment, testing and
applicable compliance. No verified bill of materials, wiring diagram, actuator
specification, safety certification or production-ready physical robot is
provided by H1 v1.0. No commands are sent to a physical device.

## 6. Continue in Digital Bricks Studio
Copy the project brief or open GENIE-PROJECT-BRIEF.txt in the downloaded ZIP.
Paste the brief into Digital Bricks Studio's Genie to study the project,
request explanations and plan further work. The studio link is a learning
handoff, not an automatic import or remote hardware-control connection.
Physical device connectivity would require a separately validated, permissioned
and safe interface.

## Licensing and ownership
The original Digital Valley educational design source and geometry are provided
under the MIT terms in LICENSE.txt; attribution and license notices are retained.
The design is released for study, customization and simulation, not with a
warranty. The licensed materials do not imply trademark clearance or exclusive
rights in third-party technology. The Digital Valley name and marks are not
licensed by the source-code license. See REFERENCES.md for research context.

The externally sourced appearance assets are CC0, not MIT or proprietary Digital Valley meshes. See ASSET-NOTICE.txt.

## 254-position conceptual anatomy atlas
Use **Reveal all 254 component positions** for a single interactive atlas with an
actual separated exterior shell study and numbered schematic component
positions in 13 subsystems. The model has 18 illustrative exterior shell
regions plus the head; the surrounding 254 individually selectable positions
are an educational functional decomposition, not a measured count of parts in
a manufacturable H1, a purchase list, electrical diagram or tested safety system.
Export the complete atlas as SVG or the concept catalog as CSV. The file
parts_catalog.csv and the editable JavaScript catalog explain each component
category. Exploded mesh regions are approximate visual divisions; edges and
cut surfaces must not be interpreted as actual fabrication interfaces.

## Component workbench: actual selectable 3D study geometry
Every one of the 254 conceptual positions maps to one of 52 real downloadable
3D geometries: separated pieces of H1's sculpted exterior, CC0 component
references (e.g. a servo, planetary gear, bearing, board, threaded bolt, cell,
fan), and original detailed visual concepts (e.g. thumb segments, digit
links, neck and knee joint studies). Repeated/mirrored learning positions may
share one reference. Select an atlas thumbnail or a body-region hotspot to
open the actual mesh, orbit, zoom and inspect its purpose. Devices without
WebGL see actual renders of the same downloadable geometry.
Download GLB for visual inspection in a 3D editor, STL for an independent
100 mm maximum-dimension non-powered display study (millimeter units; inspect
mesh closure and slicer suitability), or the study package with source notice.
The individual study models are normalized separately and **do not fit
together as a validated build kit**. No loads, dimensions, wiring, actuator
or safety specifications are established. Real hardware requires mechanical,
electrical and controls design, tested parts, supervised assembly and safety
validation. For the component sources and learning-position mapping, see
component-manifest.json and parts_catalog.csv. The component library generator,
package script and component workbench source are downloadable in the project.
Individual component packs are fetched only when a component is selected.

Exterior refinement v2: exterior_v2.py adds actual surface-projected neck, abdomen, knee, thumb/finger, ankle and foot detail to a copy of the precision model. It is cosmetic 3D exterior geometry, not functional actuation. The updated 4K product render depicts the upgraded model. The component-source-links.json file records the verified public CC0 asset download locations.
