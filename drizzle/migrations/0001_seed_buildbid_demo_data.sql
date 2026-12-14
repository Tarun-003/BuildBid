INSERT INTO public.builders (id, name, email) VALUES
('10000000-0000-4000-8000-000000000001', 'Vikram Rao', 'builder@buildbid.com');

INSERT INTO public.clients (id, builder_id, client_id, activation_code, is_activated, emd_verified, name, phone, email, type, created_at) VALUES
('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'CLT-2026-8492', '482913', false, false, 'Ananya Mehta', '+91 98201 44120', 'ananya.mehta@example.com', 'Custom Build Client', '2026-11-28'),
('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'CLT-2026-5621', '730561', true, false, 'Priya Nair', '+91 98450 77310', 'priya.nair@example.com', 'Custom Build Client', '2026-07-20'),
('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'CLT-2026-3107', '915204', true, true, 'Rohan Kapoor', '+91 99870 21533', 'rohan.kapoor@example.com', 'Auction Bidder', '2026-11-12'),
('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'CLT-2026-7744', '461820', true, true, 'Arjun Shetty', '+91 99001 28374', 'arjun.shetty@example.com', 'Auction Bidder', '2026-10-04'),
('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000001', 'CLT-2026-6218', '827364', true, true, 'Neha Gupta', '+91 98860 51249', 'neha.gupta@example.com', 'Auction Bidder', '2026-09-18');

INSERT INTO public.projects (id, builder_id, client_id, slug, name, kind, location, base_budget, planned_handover, status, passport_id, image_url) VALUES
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000002', 'greenview-14', 'Greenview Villa - Plot 14', 'custom', 'Whitefield, Bengaluru', 8500000, '2027-06-30', 'Under Construction', null, null),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', null, 'horizon-08', 'Horizon Heights - Villa 08', 'spec', 'Sarjapur Road, Bengaluru', 12400000, '2026-11-30', 'Completed', null, '/__l5e/assets-v1/32ed25a9-bfec-4884-b0ec-7d41405c9bd2/horizon.jpg'),
('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', null, 'skyline-03', 'Skyline Residency - Villa 03', 'spec', 'Hennur Road, Bengaluru', 11800000, '2026-11-30', 'Released for Bid', 'CP-SKYLINE-03-2026', '/__l5e/assets-v1/279f15e1-a201-4160-87be-610b40063d4f/skyline.jpg');

INSERT INTO public.milestones (project_id, builder_id, name, position, planned_start, planned_end, actual_start, actual_end, percent) VALUES
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Excavation', 0, '2026-08-01', '2026-08-20', '2026-08-01', '2026-08-22', 100),
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Foundation', 1, '2026-08-21', '2026-09-25', '2026-08-23', '2026-10-02', 100),
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Structure/Framing', 2, '2026-09-26', '2026-12-20', '2026-10-03', null, 60),
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Roofing', 3, '2026-12-21', '2027-01-31', null, null, 0),
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'MEP (Plumbing & Electrical)', 4, '2027-02-01', '2027-03-31', null, null, 0),
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Flooring & Finishes', 5, '2027-04-01', '2027-05-31', null, null, 0),
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Snag-List & Handover', 6, '2027-06-01', '2027-06-30', null, null, 0),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Excavation', 0, '2025-12-01', '2025-12-20', '2025-12-01', '2025-12-19', 100),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Foundation', 1, '2025-12-21', '2026-02-10', '2025-12-20', '2026-02-12', 100),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Structure/Framing', 2, '2026-02-11', '2026-05-15', '2026-02-13', '2026-05-14', 100),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Roofing', 3, '2026-05-16', '2026-06-30', '2026-05-15', '2026-06-28', 100),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'MEP (Plumbing & Electrical)', 4, '2026-07-01', '2026-08-31', '2026-06-29', '2026-08-30', 100),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Flooring & Finishes', 5, '2026-09-01', '2026-10-31', '2026-08-31', '2026-10-29', 100),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Snag-List & Handover', 6, '2026-11-01', '2026-11-30', '2026-10-30', '2026-11-28', 100);

INSERT INTO public.milestones (project_id, builder_id, name, position, planned_start, planned_end, actual_start, actual_end, percent)
SELECT '30000000-0000-4000-8000-000000000003', builder_id, name, position, planned_start, planned_end, actual_start, actual_end, percent FROM public.milestones WHERE project_id = '30000000-0000-4000-8000-000000000002';

INSERT INTO public.daily_updates (id, project_id, builder_id, date, weather, notes, photos, author) VALUES
('60000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2026-12-05', 'Sunny', 'First-floor column shuttering complete. Rebar inspection passed by structural engineer. Slab pour scheduled for Dec 9.', ARRAY['/site/structure.jpg'], 'Site Engineer – Karthik'),
('60000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2026-10-01', 'Rain', 'Foundation curing extended 2 days due to rain. Plinth beam waterproofing applied.', ARRAY['/site/foundation.jpg'], 'Site Engineer – Karthik'),
('60000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', '2026-08-03', 'Sunny', 'Excavation started. Boundary marking verified with survey; soil test report shared.', ARRAY['/site/excavation.jpg'], 'Site Engineer – Karthik'),
('60000000-0000-4000-8000-000000000004', '30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', '2026-11-28', 'Sunny', 'Final snag walk-through closed. Occupancy certificate received. Deep cleaning done.', '{}', 'Project Manager – Meera'),
('60000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '2026-11-20', 'Sunny', 'Handover-ready. Final finishes and landscaping complete.', ARRAY['/__l5e/assets-v1/279f15e1-a201-4160-87be-610b40063d4f/skyline.jpg'], 'Project Manager – Meera'),
('60000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '2026-03-10', 'Cloudy', 'Ground-floor columns cast with M30 concrete; cube tests passed.', ARRAY['/site/structure.jpg'], 'Site Engineer – Karthik'),
('60000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', '2026-01-15', 'Sunny', 'Footings poured and cured; plinth beam waterproofed.', ARRAY['/site/foundation.jpg', '/site/excavation.jpg'], 'Site Engineer – Karthik');

INSERT INTO public.change_orders (id, project_id, builder_id, title, description, cost, days, status, signed_by, signed_at, created_at) VALUES
('70000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Additional master-bedroom balcony', 'Cantilevered 6x10 ft balcony with MS railing on the first floor.', 185000, 10, 'Approved', 'CLT-2026-5621', '2026-10-12', '2026-10-10'),
('70000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Upgrade main door to solid teak', 'Replace flush door with 8 ft solid Burma teak, brass hardware.', 68000, 4, 'Pending', null, null, '2026-12-02');

INSERT INTO public.selections (project_id, builder_id, category_id, option_id) VALUES
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'flooring', 'marble'),
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'sanitary', 'std'),
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'paint', 'white'),
('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'kitchen', 'basic'),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'flooring', 'wood'),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'sanitary', 'kohler'),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'paint', 'sage'),
('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'kitchen', 'island'),
('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'flooring', 'wood'),
('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'sanitary', 'kohler'),
('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'paint', 'sage'),
('30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'kitchen', 'island');

INSERT INTO public.snag_items (id, project_id, builder_id, room, description, resolved, logged_at) VALUES
('80000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Master Bedroom', 'Wardrobe shutter misaligned', true, '2026-11-20'),
('80000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Bathrooms', 'Grout gap near shower tray', true, '2026-11-20');

INSERT INTO public.auctions (id, project_id, builder_id, title, location, image_url, mode, base_price, increment, ends_at, status, specs) VALUES
('40000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Skyline Residency - Villa 03', 'Hennur Road, Bengaluru', '/__l5e/assets-v1/279f15e1-a201-4160-87be-610b40063d4f/skyline.jpg', 'live', 12500000, 100000, now() + interval '25 minutes', 'Live', '{"concrete":"M25 (slabs, beams) · M30 (columns)","steel":"Fe 550D TMT — JSW Neosteel","cement":"UltraTech OPC 53 Grade","brands":[{"item":"Electrical wiring","brand":"Finolex FR-LSH"},{"item":"Plumbing (CPVC/UPVC)","brand":"Astral"},{"item":"Switches","brand":"Legrand Myrius"},{"item":"Windows","brand":"Fenesta uPVC"},{"item":"Waterproofing chemicals","brand":"Dr. Fixit"}],"waterproofing":[{"check":"Terrace ponding test (48 hr)","result":"Passed — no seepage","date":"2026-06-30"},{"check":"Bathroom flood test","result":"Passed","date":"2026-08-12"},{"check":"Sump & overhead tank leak test","result":"Passed","date":"2026-08-20"}],"documents":[{"name":"RERA Registration","ref":"PRM/KA/RERA/1251/308/PR/2026"},{"name":"Occupancy Certificate","ref":"OC/BBMP/2026/4471"},{"name":"Structural Stability Certificate","ref":"SSC-2026-0917"},{"name":"Approved Building Plan","ref":"BBMP/LP/2025/2210"}]}'::jsonb);

INSERT INTO public.auction_private (auction_id, builder_id, reserve_price) VALUES ('40000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 14000000);

INSERT INTO public.bids (id, auction_id, client_id, amount, placed_at) VALUES
('50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 12500000, now() - interval '40 minutes'),
('50000000-0000-4000-8000-000000000002', '40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000005', 12800000, now() - interval '22 minutes'),
('50000000-0000-4000-8000-000000000003', '40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000004', 13100000, now() - interval '6 minutes');

INSERT INTO public.auto_bids (auction_id, client_id, max_amount) VALUES ('40000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000005', 13600000);

INSERT INTO public.audit_logs (builder_id, action, entity_type, entity_id, details) VALUES
('10000000-0000-4000-8000-000000000001', 'project.seeded', 'project', '30000000-0000-4000-8000-000000000001', '{"source":"demo"}'::jsonb),
('10000000-0000-4000-8000-000000000001', 'auction.seeded', 'auction', '40000000-0000-4000-8000-000000000001', '{"source":"demo"}'::jsonb);