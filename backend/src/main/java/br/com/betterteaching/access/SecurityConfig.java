package br.com.betterteaching.access;

import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
class SecurityConfig {
    @Bean BCryptPasswordEncoder encoder() { return new BCryptPasswordEncoder(12); }

    @Bean UserDetailsService users(JdbcTemplate db) {
        return login -> db.query("""
            SELECT CD_EXTERNO, DS_HASH, FL_PERFIL, NU_SESSAO FROM TB_BT_USUARIO
            WHERE NM_PROVEDOR='local' AND CD_EXTERNO=? AND DS_HASH IS NOT NULL
            """, (rs,i) -> new SessionGuard.AccountUser(rs.getString(1),rs.getString(2),rs.getString(3),rs.getLong(4)),login)
            .stream().findFirst().orElseThrow(() -> new UsernameNotFoundException("Credenciais inválidas"));
    }

    @Bean SecurityFilterChain security(HttpSecurity http, JdbcTemplate db) throws Exception {
        return http
            .addFilterBefore(new SessionGuard(db),org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class)
            .headers(h->h.contentSecurityPolicy(c->c.policyDirectives(
                "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")))
            .csrf(c -> c.ignoringRequestMatchers("/api/v1/medias/simular"))
            .authorizeHttpRequests(a -> a
                .requestMatchers("/", "/index.html", "/assets/**", "/error", "/api/v1/status",
                    "/api/v1/medias/simular", "/api/v1/csrf", "/api/v1/recuperar").permitAll()
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .requestMatchers("/api/v1/turmas/**").hasRole("PROFESSOR")
                .anyRequest().authenticated())
            .requestCache(c -> c.disable())
            .exceptionHandling(c -> c.authenticationEntryPoint((r,s,e) -> s.setStatus(401)))
            .formLogin(f -> f.loginProcessingUrl("/api/v1/login")
                .successHandler((r,s,a) -> s.setStatus(204))
                .failureHandler((r,s,e) -> s.setStatus(401)).permitAll())
            .logout(l -> l.logoutUrl("/api/v1/logout").logoutSuccessHandler((r,s,a) -> s.setStatus(204)))
            .build();
    }
}
