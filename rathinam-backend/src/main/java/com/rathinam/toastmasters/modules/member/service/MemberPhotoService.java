package com.rathinam.toastmasters.modules.member.service;

import com.rathinam.toastmasters.common.exception.ResourceNotFoundException;
import com.rathinam.toastmasters.modules.gallery.service.ImageStorage;
import com.rathinam.toastmasters.modules.member.entity.MemberEntity;
import com.rathinam.toastmasters.modules.member.repository.MemberRepository;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

/** A member's profile photograph. The file lives in image storage; the member row remembers its name. */
@Service
public class MemberPhotoService {

    private final MemberRepository members;
    private final ImageStorage storage;

    public MemberPhotoService(MemberRepository members, ImageStorage storage) {
        this.members = members;
        this.storage = storage;
    }

    /** The address the app shows the photograph from, or null when there is none. The ?v= part refreshes caches after a change. */
    public static String urlFor(MemberEntity m) {
        if (m.getAvatarFile() != null) {
            return "/members/" + m.getId() + "/photo?v=" + m.getAvatarFile().substring(0, 8);
        }
        return m.getProfilePictureUrl();
    }

    @Transactional
    public String upload(UUID memberId, MultipartFile file) {
        MemberEntity m = members.findById(memberId).orElseThrow(() -> new ResourceNotFoundException("The member"));
        ImageStorage.Stored stored = storage.save(file); // validates the content is a real JPG, PNG or WEBP
        String old = m.getAvatarFile();
        m.setAvatarFile(stored.storedName());
        members.save(m);
        if (old != null) storage.delete(old);
        return urlFor(m);
    }

    @Transactional
    public void remove(UUID memberId) {
        MemberEntity m = members.findById(memberId).orElseThrow(() -> new ResourceNotFoundException("The member"));
        if (m.getAvatarFile() != null) {
            storage.delete(m.getAvatarFile());
            m.setAvatarFile(null);
            members.save(m);
        }
    }

    @Transactional(readOnly = true)
    public ImageFile file(UUID memberId) {
        MemberEntity m = members.findById(memberId).orElse(null);
        if (m == null || m.getAvatarFile() == null) return null;
        Resource r = storage.load(m.getAvatarFile());
        if (r == null) return null;
        String name = m.getAvatarFile();
        return new ImageFile(r, name.endsWith(".png") ? "image/png" : name.endsWith(".webp") ? "image/webp" : "image/jpeg");
    }

    public record ImageFile(Resource resource, String contentType) {}
}
