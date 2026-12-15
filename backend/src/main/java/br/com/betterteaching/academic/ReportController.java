package br.com.betterteaching.academic;

import java.math.BigDecimal;
import java.security.Principal;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/turmas/{codigo}")
class ReportController {
    private final DiaryService diary;
    private final JdbcTemplate db;

    ReportController(DiaryService diary,JdbcTemplate db) {
        this.diary=diary;
        this.db=db;
    }

    record Record(int chamada,String aluno,int presencas,int faltas,BigDecimal[] notas) {}
    record Event(long id,int chamada,String autor,String campo,String antes,String depois,OffsetDateTime data) {}

    @GetMapping("/boletins")
    List<Record> reports(Principal user,@PathVariable String codigo) {
        long id=diary.classroom(user,codigo);
        // A frequência é agregada antes da junção para não contar uma aula por avaliação.
        return db.query("""
            SELECT m.NU_CHAMADA,m.CD_ALUNO,f.presentes,f.faltas,
                   MAX(CASE WHEN n.NU_BIMESTRE=1 AND n.NU_AVALIACAO=1 THEN n.VL_NOTA END),
                   MAX(CASE WHEN n.NU_BIMESTRE=1 AND n.NU_AVALIACAO=2 THEN n.VL_NOTA END),
                   MAX(CASE WHEN n.NU_BIMESTRE=1 AND n.NU_AVALIACAO=3 THEN n.VL_NOTA END),
                   MAX(CASE WHEN n.NU_BIMESTRE=2 AND n.NU_AVALIACAO=1 THEN n.VL_NOTA END),
                   MAX(CASE WHEN n.NU_BIMESTRE=2 AND n.NU_AVALIACAO=2 THEN n.VL_NOTA END),
                   MAX(CASE WHEN n.NU_BIMESTRE=2 AND n.NU_AVALIACAO=3 THEN n.VL_NOTA END),
                   MAX(CASE WHEN n.NU_BIMESTRE=3 AND n.NU_AVALIACAO=1 THEN n.VL_NOTA END),
                   MAX(CASE WHEN n.NU_BIMESTRE=3 AND n.NU_AVALIACAO=2 THEN n.VL_NOTA END),
                   MAX(CASE WHEN n.NU_BIMESTRE=3 AND n.NU_AVALIACAO=3 THEN n.VL_NOTA END),
                   MAX(CASE WHEN n.NU_BIMESTRE=4 AND n.NU_AVALIACAO=1 THEN n.VL_NOTA END),
                   MAX(CASE WHEN n.NU_BIMESTRE=4 AND n.NU_AVALIACAO=2 THEN n.VL_NOTA END),
                   MAX(CASE WHEN n.NU_BIMESTRE=4 AND n.NU_AVALIACAO=3 THEN n.VL_NOTA END)
              FROM TB_BT_MATRICULA m
              LEFT JOIN TB_BT_NOTA n ON n.ID_MATRICULA=m.ID_MATRICULA
              LEFT JOIN (
                SELECT a.ID_MATRICULA,SUM(CASE WHEN a.FL_PRESENCA='P' THEN 1 ELSE 0 END) presentes,
                       SUM(CASE WHEN a.FL_PRESENCA='F' THEN 1 ELSE 0 END) faltas
                  FROM TB_BT_FREQUENCIA a JOIN TB_BT_MATRICULA b ON b.ID_MATRICULA=a.ID_MATRICULA
                 WHERE b.ID_TURMA=? GROUP BY a.ID_MATRICULA
              ) f ON f.ID_MATRICULA=m.ID_MATRICULA
             WHERE m.ID_TURMA=?
             GROUP BY m.NU_CHAMADA,m.CD_ALUNO,f.presentes,f.faltas
             ORDER BY m.NU_CHAMADA
            """, (rs, row) -> {
                BigDecimal[] grades = new BigDecimal[12];
                for (int i = 0; i < grades.length; i++) grades[i] = rs.getBigDecimal(5 + i);
                return new Record(rs.getInt(1), rs.getString(2), rs.getInt(3), rs.getInt(4), grades);
            }, id, id);
    }

    @GetMapping("/historico")
    List<Event> events(Principal user,@PathVariable String codigo,@RequestParam(required=false) Long antes) {
        long id=diary.classroom(user,codigo);
        return db.query("""
            SELECT h.ID_EVENTO,m.NU_CHAMADA,u.CD_EXTERNO,h.DS_CAMPO,h.VL_ANTERIOR,h.VL_NOVO,h.DT_EVENTO
              FROM (
                SELECT ID_EVENTO,ID_TURMA,ID_MATRICULA,ID_AUTOR,DS_CAMPO,VL_ANTERIOR,VL_NOVO,DT_EVENTO
                  FROM TB_BT_HISTORICO
                 WHERE ID_TURMA=? AND ID_EVENTO<?
                 ORDER BY ID_EVENTO DESC FETCH FIRST 50 ROWS ONLY
              ) h
              JOIN TB_BT_MATRICULA m ON h.ID_MATRICULA=m.ID_MATRICULA AND h.ID_TURMA=m.ID_TURMA
              JOIN TB_BT_USUARIO u ON u.ID_USUARIO=h.ID_AUTOR
             ORDER BY h.ID_EVENTO DESC
            """,(rs,i)->new Event(rs.getLong(1),rs.getInt(2),rs.getString(3),rs.getString(4),
                    rs.getString(5),rs.getString(6),rs.getObject(7,OffsetDateTime.class)),id,antes==null?Long.MAX_VALUE:antes);
    }
}
