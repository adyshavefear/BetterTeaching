package br.com.betterteaching.access;

import java.io.IOException;
import java.util.*;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.filter.OncePerRequestFilter;

final class SessionGuard extends OncePerRequestFilter {
    static final class AccountUser extends User {
        final long version;
        AccountUser(String name,String hash,String role,long version) {
            super(name,hash,List.of(new SimpleGrantedAuthority("ROLE_"+role)));
            this.version=version;
        }
    }
    private final JdbcTemplate db;
    private final Map<String,Integer> counts=new LinkedHashMap<>();
    private long window;

    SessionGuard(JdbcTemplate db){this.db=db;}

    private synchronized boolean allowed(String address){
        long minute=System.currentTimeMillis()/60000;
        if(minute!=window){window=minute;counts.clear();}
        if(counts.size()>=10000 && !counts.containsKey(address))return false;
        return counts.merge(address,1,Integer::sum)<=12;
    }

    @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
            throws ServletException,IOException {
        if(req.getMethod().equals("POST") && Set.of("/api/v1/login","/api/v1/recuperar",
                "/api/v1/conta/senha","/api/v1/conta/codigo").contains(req.getServletPath())
                && !allowed(req.getRemoteAddr())){
            res.setStatus(429);
            return;
        }
        var auth=SecurityContextHolder.getContext().getAuthentication();
        if(auth!=null && auth.getPrincipal() instanceof AccountUser user){
            var versions=db.query("SELECT NU_SESSAO,FL_PERFIL FROM TB_BT_USUARIO WHERE NM_PROVEDOR='local' AND CD_EXTERNO=?",
                    (rs,i)->rs.getLong(1)==user.version && user.getAuthorities().contains(
                        new SimpleGrantedAuthority("ROLE_"+rs.getString(2))),user.getUsername());
            if(versions.isEmpty() || !versions.get(0)){
                if(req.getSession(false)!=null) req.getSession(false).invalidate();
                SecurityContextHolder.clearContext();
                res.setStatus(401);
                return;
            }
        }
        chain.doFilter(req,res);
    }
}
