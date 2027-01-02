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
- inspection.json and inspection.mjs: actual-model camera inspection catalog;
- training.json: virtual observations, actions and outcome records;
- GENIE-PROJECT-BRIEF.txt, MANUAL.md, REFERENCES.md and LICENSE.txt.

The GLB is an adapted CC0 appearance asset, not a rigged controller model.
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
