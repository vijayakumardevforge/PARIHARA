package com.parihara.backend.config;

import com.parihara.backend.entity.Category;
import com.parihara.backend.entity.User;
import com.parihara.backend.entity.enums.RoleName;
import com.parihara.backend.repository.CategoryRepository;
import com.parihara.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${parihara.seed.categories-enabled:true}")
    private boolean seedCategories;

    @Value("${parihara.seed.admin-email:admin@parihara.local}")
    private String adminEmail;

    @Value("${parihara.seed.admin-password:}")
    private String adminPassword;

    public DataInitializer(
            CategoryRepository categoryRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (seedCategories && categoryRepository.count() == 0) {
            List<Category> defaults = List.of(
                    createCategory("Education", "Tuition fees, books, educational equipment, and academic assistance."),
                    createCategory("Medical", "Hospitalization, surgery, diagnostics, medicines, and medical treatments."),
                    createCategory("Emergency", "Urgent personal or family crisis requiring immediate financial support."),
                    createCategory("Disaster Relief", "Relief, shelter, food, and recovery support after disasters.")
            );
            categoryRepository.saveAll(defaults);
        }

        if (adminPassword != null && !adminPassword.isBlank()
                && !userRepository.existsByEmailIgnoreCase(adminEmail)) {
            User admin = new User();
            admin.setEmail(adminEmail.toLowerCase().trim());
            admin.setFullName("Parihara Admin");
            admin.setPasswordHash(passwordEncoder.encode(adminPassword));
            admin.addRole(RoleName.ADMIN);
            userRepository.save(admin);
        }
    }

    private Category createCategory(String name, String description) {
        Category c = new Category();
        c.setName(name);
        c.setDescription(description);
        c.setActive(true);
        return c;
    }
}
