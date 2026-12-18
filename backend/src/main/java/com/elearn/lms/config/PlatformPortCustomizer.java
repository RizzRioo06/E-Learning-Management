package com.elearn.lms.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.server.ConfigurableWebServerFactory;
import org.springframework.boot.web.server.WebServerFactoryCustomizer;
import org.springframework.stereotype.Component;

/** A hosting platform's PORT takes precedence even when SERVER_PORT is also exported. */
@Component
public class PlatformPortCustomizer implements WebServerFactoryCustomizer<ConfigurableWebServerFactory> {
    private final Integer port;
    public PlatformPortCustomizer(@Value("${PORT:}") String platformPort) {
        port = platformPort.isBlank() ? null : Integer.valueOf(platformPort);
        if (port != null && (port < 0 || port > 65535)) throw new IllegalArgumentException("PORT must be between 0 and 65535");
    }
    @Override
    public void customize(ConfigurableWebServerFactory factory) {
        // Spring's relaxed environment binding otherwise gives SERVER_PORT priority over application.properties.
        if (port != null) factory.setPort(port);
    }
}
