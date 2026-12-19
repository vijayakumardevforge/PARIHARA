-- Initial Parihara Fundraising Categories Seed
INSERT INTO categories (name, description, is_active) VALUES
    ('Education', 'Tuition fees, books, educational equipment, and academic assistance.', TRUE),
    ('Medical', 'Hospitalization, surgery, diagnostics, medicines, and medical treatments.', TRUE),
    ('Emergency', 'Urgent personal or family crisis requiring immediate financial support.', TRUE),
    ('Disaster Relief', 'Relief, shelter, food, and recovery support after natural or local disasters.', TRUE)
ON CONFLICT (name) DO NOTHING;
