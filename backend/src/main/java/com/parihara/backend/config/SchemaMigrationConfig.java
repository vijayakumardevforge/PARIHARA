package com.parihara.backend.config;

import org.springframework.beans.factory.InitializingBean;
import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.beans.factory.config.ConfigurableListableBeanFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Configuration
public class SchemaMigrationConfig {

    @Bean
    public SchemaEnsureRunner schemaEnsureRunner(DataSource dataSource) {
        return new SchemaEnsureRunner(dataSource);
    }

    @Bean
    public static BeanFactoryPostProcessor entityManagerFactorySchemaDependency() {
        return (ConfigurableListableBeanFactory beanFactory) -> {
            if (beanFactory.containsBeanDefinition("entityManagerFactory")) {
                BeanDefinition def = beanFactory.getBeanDefinition("entityManagerFactory");
                String[] existing = def.getDependsOn();
                List<String> deps = existing == null ? new ArrayList<>() : new ArrayList<>(Arrays.asList(existing));
                if (!deps.contains("schemaEnsureRunner")) {
                    deps.add("schemaEnsureRunner");
                    def.setDependsOn(deps.toArray(String[]::new));
                }
            }
        };
    }

    public static class SchemaEnsureRunner implements InitializingBean {
        private final DataSource dataSource;

        public SchemaEnsureRunner(DataSource dataSource) {
            this.dataSource = dataSource;
        }

        @Override
        public void afterPropertiesSet() throws Exception {
            try (Connection conn = dataSource.getConnection();
                 Statement st = conn.createStatement()) {
                String product = conn.getMetaData().getDatabaseProductName();
                if (product != null && product.toLowerCase().contains("postgresql")) {
                    st.execute("ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS public_share_enabled BOOLEAN NOT NULL DEFAULT FALSE");
                }
            }
        }
    }
}
