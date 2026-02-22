package io.tds.controlplane.config;

import io.tds.controlplane.security.JwtFilter;
import io.tds.controlplane.security.JwtRealm;
import org.apache.shiro.mgt.SecurityManager;
import org.apache.shiro.spring.web.ShiroFilterFactoryBean;
import org.apache.shiro.web.mgt.DefaultWebSecurityManager;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

@Configuration
@ConditionalOnProperty(prefix = "app.auth", name = "enabled", havingValue = "true")
public class ShiroConfig {
    private final JwtRealm jwtRealm;

    @Value("${app.auth.enabled:true}")
    private boolean authEnabled;

    public ShiroConfig(JwtRealm jwtRealm) {
        this.jwtRealm = jwtRealm;
    }

    @Bean
    public SecurityManager securityManager() {
        DefaultWebSecurityManager securityManager = new DefaultWebSecurityManager();
        securityManager.setRealm(jwtRealm);
        return securityManager;
    }

    @Bean
    public ShiroFilterFactoryBean shiroFilterFactoryBean(SecurityManager securityManager) {
        ShiroFilterFactoryBean bean = new ShiroFilterFactoryBean();
        bean.setSecurityManager(securityManager);

        Map<String, javax.servlet.Filter> filters = new HashMap<String, javax.servlet.Filter>();
        filters.put("jwt", new JwtFilter());
        bean.setFilters(filters);

        LinkedHashMap<String, String> chains = new LinkedHashMap<String, String>();
        chains.put("/health", "anon");
        chains.put("/actuator/health", "anon");
        chains.put("/v3/api-docs/**", "anon");
        chains.put("/doc.html", "anon");
        if (authEnabled) {
            chains.put("/v1/**", "jwt");
        } else {
            chains.put("/v1/**", "anon");
        }
        chains.put("/**", "anon");
        bean.setFilterChainDefinitionMap(chains);
        return bean;
    }
}
