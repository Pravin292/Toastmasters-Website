package com.rathinam.toastmasters.modules.pathway.progress;

import com.rathinam.toastmasters.common.dto.ApiResponse;
import com.rathinam.toastmasters.config.security.MemberAccessPolicy;
import com.rathinam.toastmasters.modules.pathway.progress.ProgressDtos.*;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/pathways/progress")
public class ProgressController {

    private static final String OFFICER = "hasAnyRole('ADMIN', 'PRESIDENT', 'OFFICER')";

    private final ProgressService service;

    public ProgressController(ProgressService service) {
        this.service = service;
    }

    @GetMapping
    public ApiResponse<Dashboard> dashboard(Authentication auth) {
        return ApiResponse.success(service.dashboard(auth.getName(), MemberAccessPolicy.isOfficer(auth)), "Progress retrieved");
    }

    @PutMapping("/records")
    @PreAuthorize(OFFICER)
    public ApiResponse<MemberProgress> verify(@Valid @RequestBody RecordRequest req, Authentication auth) {
        return ApiResponse.success(service.verifyLevel(req, auth.getName()), "Level recorded as verified");
    }

    @DeleteMapping("/records/{id}")
    @PreAuthorize(OFFICER)
    public ApiResponse<Void> delete(@PathVariable UUID id) {
        service.deleteRecord(id);
        return ApiResponse.success(null, "Record removed");
    }

    @GetMapping("/review")
    @PreAuthorize(OFFICER)
    public ApiResponse<List<ReviewItem>> review() {
        return ApiResponse.success(service.reviewQueue(), "Records awaiting review");
    }

    @PostMapping("/records/{id}/confirm")
    @PreAuthorize(OFFICER)
    public ApiResponse<Void> confirm(@PathVariable UUID id, Authentication auth) {
        service.confirm(id, auth.getName());
        return ApiResponse.success(null, "Record confirmed");
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize(OFFICER)
    public ApiResponse<ImportResult> importCsv(@RequestPart("file") MultipartFile file,
                                               @RequestParam(defaultValue = "Toastmasters Club Central report") String sourceName,
                                               @RequestParam(defaultValue = "true") boolean official,
                                               Authentication auth) {
        return ApiResponse.success(service.importCsv(file, sourceName.trim(), official, auth.getName()), "Import finished");
    }

    @GetMapping("/imports")
    @PreAuthorize(OFFICER)
    public ApiResponse<List<BatchView>> imports() {
        return ApiResponse.success(service.history(), "Import history");
    }
}
