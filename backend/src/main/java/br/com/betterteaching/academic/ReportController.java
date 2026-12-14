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
            SELECT m.NU_CHAMADA,m.CD_ALUNO,f.presentes,f.faltas,n.NU_BIMESTRE,n.NU_AVALIACAO,n.VL_NOTA
              FROM TB_BT_MATRICULA m
              LEFT JOIN TB_BT_NOTA n ON n.ID_MATRICULA=m.ID_MATRICULA
              LEFT JOIN (
                SELECT a.ID_MATRICULA,SUM(CASE WHEN a.FL_PRESENCA='P' THEN 1 ELSE 0 END) presentes,
                       SUM(CASE WHEN a.FL_PRESENCA='F' THEN 1 ELSE 0 END) faltas
                  FROM TB_BT_FREQUENCIA a JOIN TB_BT_MATRICULA b ON b.ID_MATRICULA=a.ID_MATRICULA
                 WHERE b.ID_TURMA=? GROUP BY a.ID_MATRICULA
              ) f ON f.ID_MATRICULA=m.ID_MATRICULA
             WHERE m.ID_TURMA=? ORDER BY m.NU_CHAMADA
            """,rs->{
            var result=new java.util.ArrayList<Record>();
            Record row=null;
            while(rs.next()){
                if(row==null || row.chamada()!=rs.getInt(1)){
                    row=new Record(rs.getInt(1),rs.getString(2),rs.getInt(3),rs.getInt(4),new BigDecimal[12]);
                    result.add(row);
                }
                if(rs.getInt(5)>0) row.notas()[(rs.getInt(5)-1)*3+rs.getInt(6)-1]=rs.getBigDecimal(7);
            }
            return result;
        },id,id);
    }

    @GetMapping("/historico")
    List<Event> events(Principal user,@PathVariable String codigo,@RequestParam(required=false) Long antes) {
        long id=diary.classroom(user,codigo);
        return db.query("""
            SELECT h.ID_EVENTO,m.NU_CHAMADA,u.CD_EXTERNO,h.DS_CAMPO,h.VL_ANTERIOR,h.VL_NOVO,h.DT_EVENTO
              FROM TB_BT_HISTORICO h JOIN TB_BT_MATRICULA m ON h.ID_MATRICULA=m.ID_MATRICULA
              JOIN TB_BT_USUARIO u ON u.ID_USUARIO=h.ID_AUTOR
             WHERE m.ID_TURMA=? AND h.ID_EVENTO<? ORDER BY h.ID_EVENTO DESC FETCH FIRST 50 ROWS ONLY
            """,(rs,i)->new Event(rs.getLong(1),rs.getInt(2),rs.getString(3),rs.getString(4),
                    rs.getString(5),rs.getString(6),rs.getObject(7,OffsetDateTime.class)),id,antes==null?Long.MAX_VALUE:antes);
    }
}
