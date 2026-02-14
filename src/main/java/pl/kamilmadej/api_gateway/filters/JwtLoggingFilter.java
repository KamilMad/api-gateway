package pl.kamilmadej.api_gateway.filters;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

@Component
public class JwtLoggingFilter implements GlobalFilter {
    private static final Logger log = LoggerFactory.getLogger(JwtLoggingFilter.class);

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        return exchange.getPrincipal()
                .cast(OAuth2AuthenticationToken.class)
                .doOnNext(token -> {
                    log.info("===============================================");
                    token.getPrincipal().getAttributes().forEach((key, value) -> {
                        log.info("Key: {} , value: {}", key, value);
                    });
                    log.info("===============================================");
                })
                .then(chain.filter(exchange));
    }
}
