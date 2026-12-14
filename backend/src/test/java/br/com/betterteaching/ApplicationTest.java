package br.com.betterteaching;

import static org.assertj.core.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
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
}
