package io.tds.controlplane.config;

import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Configuration;

import javax.annotation.PostConstruct;
import java.security.Security;

@Configuration
public class CryptoProviderConfig {
    private static final Logger log = LoggerFactory.getLogger(CryptoProviderConfig.class);

    @PostConstruct
    public void registerProvider() {
        if (Security.getProvider("BC") == null) {
            Security.addProvider(new BouncyCastleProvider());
            log.info("Bouncy Castle provider registered");
        }
    }
}
