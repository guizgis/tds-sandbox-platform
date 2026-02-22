package io.tds.controlplane.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
public class DataSourceStartupGuard implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSourceStartupGuard.class);

    @Value("${app.datasource.mysql.enabled:false}")
    private boolean mysqlEnabled;
    @Value("${app.datasource.mysql.url:}")
    private String mysqlUrl;
    @Value("${app.datasource.oracle.enabled:false}")
    private boolean oracleEnabled;
    @Value("${app.datasource.oracle.url:}")
    private String oracleUrl;

    @Override
    public void run(ApplicationArguments args) {
        if (mysqlEnabled && !StringUtils.hasText(mysqlUrl)) {
            throw new IllegalStateException("MySQL datasource is enabled but url is empty");
        }
        if (oracleEnabled && !StringUtils.hasText(oracleUrl)) {
            throw new IllegalStateException("Oracle datasource is enabled but url is empty");
        }
        log.info("Datasource startup guard passed. mysqlEnabled={}, oracleEnabled={}", mysqlEnabled, oracleEnabled);
    }
}
