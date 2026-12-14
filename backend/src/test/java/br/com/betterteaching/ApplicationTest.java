package br.com.betterteaching;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@ActiveProfiles("test")
@AutoConfigureMockMvc
@Transactional
class ApplicationTest {
    @Autowired MockMvc api;
    @Autowired JdbcTemplate db;

    @Test void schemaReady() throws Exception {
        api.perform(get("/api/v1/status")).andExpect(status().isOk()).andExpect(jsonPath("$.ready").value(true));
    }

    @Test void zeroIsNotMissing() throws Exception {
        api.perform(post("/api/v1/medias/simular").contentType("application/json")
                .content("{\"notas\":[0,10,null,null],\"meta\":7}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.media").value(5.0))
                .andExpect(jsonPath("$.necessaria").value(9.0)).andExpect(jsonPath("$.pendentes").value(2));
    }

    @Test void roundsRequiredGradeUp() throws Exception {
        api.perform(post("/api/v1/medias/simular").contentType("application/json")
                .content("{\"notas\":[8,null,null,null],\"meta\":7}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.necessaria").value(6.7));
    }

    @Test void rejectsInvalidPayloads() throws Exception {
        for (String body : new String[]{"[10.1,0,1,2]","[1.11,null,2,3]","[1,2]","null"})
            api.perform(post("/api/v1/medias/simular").contentType("application/json")
                .content("{\"notas\":"+body+",\"meta\":7}")).andExpect(status().isBadRequest());
    }

    @Test void guardsSchoolRecords() {
        db.update("INSERT INTO TB_BT_USUARIO (NM_PROVEDOR,CD_EXTERNO) VALUES ('teste','abc')");
        db.update("INSERT INTO TB_BT_TURMA (ID_USUARIO,CD_ORIGEM,NM_TURMA,NU_ANO) SELECT ID_USUARIO,'abc','8A',2026 FROM TB_BT_USUARIO");
        db.update("INSERT INTO TB_BT_MATRICULA (ID_TURMA,CD_ALUNO,NU_CHAMADA) SELECT ID_TURMA,'exemplo',1 FROM TB_BT_TURMA");
        Long id = db.queryForObject("SELECT ID_MATRICULA FROM TB_BT_MATRICULA", Long.class);
        String sql = "INSERT INTO TB_BT_NOTA (ID_MATRICULA,NU_BIMESTRE,NU_AVALIACAO,VL_NOTA) VALUES (?,?,?,?)";
        db.update(sql,id,1,1,0);
        assertThatThrownBy(()->db.update(sql,id,1,1,10)).isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(()->db.update(sql,id,1,2,11)).isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(()->db.update(sql,id,5,1,9)).isInstanceOf(DataIntegrityViolationException.class);
        assertThatThrownBy(()->db.update(sql,-1,1,1,8)).isInstanceOf(DataIntegrityViolationException.class);
    }
    @Test void protectsAccountsAndClasses() throws Exception {
        api.perform(get("/api/v1/conta")).andExpect(status().isUnauthorized());
        api.perform(get("/api/v1/admin/professores").with(user("p").roles("PROFESSOR")))
            .andExpect(status().isForbidden());
        api.perform(post("/api/v1/admin/professores").with(user("admin").roles("ADMIN")))
            .andExpect(status().isForbidden());
        for(String login : new String[]{"ana","bia"}) {
            api.perform(post("/api/v1/admin/professores").with(user("admin").roles("ADMIN")).with(csrf())
                .contentType("application/json").content("""
                {"login":"%s","senha":"teste-ficticio","validade":"2099-01-01"}
                """.formatted(login))).andExpect(status().isCreated());
        }
        api.perform(post("/api/v1/login").with(csrf()).param("username","ana").param("password","teste-ficticio"))
            .andExpect(status().isNoContent());
        var ana=user("ana").roles("PROFESSOR");
        api.perform(post("/api/v1/turmas").with(ana).with(csrf()).contentType("application/json")
            .content("{\"nome\":\"8A\",\"ano\":2026}")).andExpect(status().isCreated());
        api.perform(get("/api/v1/turmas").with(ana)).andExpect(jsonPath("$[0].nome").value("8A"));
        api.perform(get("/api/v1/turmas").with(user("bia").roles("PROFESSOR"))).andExpect(jsonPath("$").isEmpty());
        Long id=db.queryForObject("SELECT ID_USUARIO FROM TB_BT_USUARIO WHERE CD_EXTERNO='ana'",Long.class);
        for(int i=0;i<2;i++) {
            api.perform(put("/api/v1/admin/professores/"+id).with(user("admin").roles("ADMIN")).with(csrf())
                .contentType("application/json").content("""
                {"versao":0,"suspensa":true,"validade":"2099-01-01"}
                """)).andExpect(status().is(i==0?204:409));
        }
        api.perform(get("/api/v1/turmas").with(ana)).andExpect(status().isForbidden());
        db.update("UPDATE TB_BT_ASSINATURA SET FL_SUSPENSA='N',DT_VALIDADE=DATE '2000-01-01'");
        api.perform(get("/api/v1/turmas").with(ana)).andExpect(status().isForbidden());
    }
}
