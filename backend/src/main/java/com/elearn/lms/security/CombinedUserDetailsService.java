package com.elearn.lms.security;

import com.elearn.lms.repository.AdminRepository;
import com.elearn.lms.repository.StudentRepository;
import com.elearn.lms.repository.InstructorRepository;
import org.springframework.context.annotation.Primary;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;


@Service
@Primary
public class CombinedUserDetailsService implements UserDetailsService {

    private final AdminRepository adminRepository;
    private final StudentRepository studentRepository;
    private final InstructorRepository instructorRepository;

    public CombinedUserDetailsService(AdminRepository adminRepository,
                                      StudentRepository studentRepository,
                                      InstructorRepository instructorRepository) {
        this.adminRepository = adminRepository;
        this.studentRepository = studentRepository;
        this.instructorRepository = instructorRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        var candidates = new java.util.ArrayList<AccountPrincipal>();
        adminRepository.findByEmail(email).ifPresent(a -> candidates.add(new AccountPrincipal("ADMIN", a.getAdminId(), a.getEmail(), a.getPasswordHash(), a.getPermissions())));
        studentRepository.findByEmail(email).ifPresent(a -> candidates.add(new AccountPrincipal("STUDENT", a.getId(), a.getEmail(), a.getPasswordHash())));
        instructorRepository.findByEmail(email).ifPresent(a -> candidates.add(new AccountPrincipal("INSTRUCTOR", a.getId(), a.getEmail(), a.getPasswordHash())));
        // Email alone cannot select a role when separate account tables overlap.
        if (candidates.size() == 1) return candidates.get(0);
        throw new UsernameNotFoundException("User not found: " + email);
    }
}


