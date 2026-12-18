package com.rathinam.toastmasters.modules.pathway.progress;

import com.rathinam.toastmasters.common.entity.BaseEntity;
import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(name = "data_import_batches")
public class ImportBatchEntity extends BaseEntity {
    @Id @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;
    @Column(name = "source_name", nullable = false, length = 100) private String sourceName;
    @Column(name = "file_name", length = 255) private String fileName;
    @Column(name = "rows_read", nullable = false) private int rowsRead;
    @Column(name = "rows_created", nullable = false) private int rowsCreated;
    @Column(name = "rows_unchanged", nullable = false) private int rowsUnchanged;
    @Column(name = "rows_for_review", nullable = false) private int rowsForReview;
    @Column(name = "rows_unmatched", nullable = false) private int rowsUnmatched;
    @Column(name = "imported_by", length = 100) private String importedBy;

    public UUID getId() { return id; }
    public String getSourceName() { return sourceName; }
    public void setSourceName(String v) { this.sourceName = v; }
    public String getFileName() { return fileName; }
    public void setFileName(String v) { this.fileName = v; }
    public int getRowsRead() { return rowsRead; }
    public void setRowsRead(int v) { this.rowsRead = v; }
    public int getRowsCreated() { return rowsCreated; }
    public void setRowsCreated(int v) { this.rowsCreated = v; }
    public int getRowsUnchanged() { return rowsUnchanged; }
    public void setRowsUnchanged(int v) { this.rowsUnchanged = v; }
    public int getRowsForReview() { return rowsForReview; }
    public void setRowsForReview(int v) { this.rowsForReview = v; }
    public int getRowsUnmatched() { return rowsUnmatched; }
    public void setRowsUnmatched(int v) { this.rowsUnmatched = v; }
    public String getImportedBy() { return importedBy; }
    public void setImportedBy(String v) { this.importedBy = v; }
}
