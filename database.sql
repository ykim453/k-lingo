CREATE DATABASE IF NOT EXISTS klingo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE klingo;
CREATE TABLE IF NOT EXISTS PracticeAttempt (
 Id BIGINT PRIMARY KEY AUTO_INCREMENT, RequestId CHAR(36) NOT NULL UNIQUE,
 LessonId VARCHAR(40) NOT NULL, TaskId VARCHAR(40) NOT NULL,
 Type ENUM('dictation','writing') NOT NULL, AnswerJson JSON NOT NULL, FeedbackJson JSON NOT NULL,
 Score TINYINT UNSIGNED NULL, CreatedAt DATETIME NOT NULL,
 CHECK (Score IS NULL OR Score BETWEEN 0 AND 100), INDEX (LessonId,TaskId,CreatedAt)
) CHARACTER SET utf8mb4;
-- 콘텐츠 정의는 Data/lessons.json에서 관리합니다. ID는 변경하지 마세요.
CREATE TABLE IF NOT EXISTS DailyReminder (
 DeviceId CHAR(64) PRIMARY KEY, Revision CHAR(32) NOT NULL,
 Endpoint TEXT NOT NULL, P256Dh VARCHAR(100) NOT NULL, AuthKey VARCHAR(30) NOT NULL,
 `LocalTime` CHAR(5) NOT NULL, Zone VARCHAR(128) NOT NULL, DueUtc DATETIME NOT NULL,
 INDEX (DueUtc)
);
CREATE TABLE IF NOT EXISTS SavedExpressions (
 SegmentId INT PRIMARY KEY,
 CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS LearningProgress (
 ContentId INT PRIMARY KEY,
 LastScore INT NOT NULL,
 CompletedAt DATETIME NOT NULL,
 CONSTRAINT chk_score CHECK (LastScore BETWEEN 0 AND 100)
);

-- 회원 데이터는 아래 테이블에서 관리합니다. 기존 시연용 행은 소유자를 알 수
-- 없으므로 위의 테이블에 그대로 보존하며 새 회원에게 자동으로 귀속하지 않습니다.
CREATE TABLE IF NOT EXISTS AppUser (
 Id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 Email VARCHAR(254) NOT NULL,
 NormalizedEmail VARCHAR(254) COLLATE utf8mb4_bin NOT NULL,
 DisplayName VARCHAR(60) NOT NULL,
 PasswordHash VARCHAR(512) NOT NULL,
 FailedLogins INT NOT NULL DEFAULT 0,
 LockoutEndUtc DATETIME(6) NULL,
 CreatedAt DATETIME(6) NOT NULL,
 UNIQUE KEY ux_appuser_email (NormalizedEmail)
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS AuthSession (
 Id CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 UserId CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 ExpiresAt DATETIME(6) NOT NULL,
 INDEX ix_authsession_user (UserId),
 INDEX ix_authsession_expiry (ExpiresAt),
 CONSTRAINT fk_authsession_user FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 기존 회원도 인증 완료로 간주하지 않습니다. 확인 절차를 통과한 회원만 기록합니다.
CREATE TABLE IF NOT EXISTS MemberEmailVerification (
 UserId CHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 ConfirmedAtUtc DATETIME(6) NOT NULL,
 CONSTRAINT fk_email_verified_user FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS AccountActionToken (
 TokenHash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 UserId CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 Purpose ENUM('verify','reset') NOT NULL,
 CreatedAtUtc DATETIME(6) NOT NULL, ExpiresAtUtc DATETIME(6) NOT NULL,
 UNIQUE KEY ux_account_action (UserId,Purpose), INDEX ix_action_expiry (ExpiresAtUtc),
 CONSTRAINT fk_account_action_user FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS AccountMailOutbox (
 Id CHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 Payload MEDIUMTEXT NULL,
 Attempts INT NOT NULL DEFAULT 0,
 NextAttemptUtc DATETIME(6) NOT NULL,
 LockedUntilUtc DATETIME(6) NULL,
 ExpiresAtUtc DATETIME(6) NOT NULL,
 SentAtUtc DATETIME(6) NULL,
 INDEX ix_mail_due (NextAttemptUtc)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS MemberPracticeAttempt (
 Id BIGINT PRIMARY KEY AUTO_INCREMENT,
 UserId CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 RequestId CHAR(36) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 LessonId VARCHAR(40) NOT NULL, TaskId VARCHAR(40) NOT NULL,
 Type ENUM('dictation','writing') NOT NULL,
 AnswerJson JSON NOT NULL, FeedbackJson JSON NOT NULL,
 Score TINYINT UNSIGNED NULL, CreatedAt DATETIME(6) NOT NULL,
 UNIQUE KEY ux_member_attempt_request (UserId,RequestId),
 INDEX ix_member_attempt_history (UserId,Id),
 INDEX ix_member_attempt_first (UserId,LessonId,TaskId,Id),
 CONSTRAINT chk_member_attempt_score CHECK (Score IS NULL OR Score BETWEEN 0 AND 100),
 CONSTRAINT fk_member_attempt_user FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS MemberSavedExpressions (
 UserId CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 SegmentId INT NOT NULL,
 CreatedAt DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
 PRIMARY KEY (UserId,SegmentId),
 CONSTRAINT fk_member_saved_user FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS MemberLearningProgress (
 UserId CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 ContentId INT NOT NULL, LastScore INT NOT NULL, CompletedAt DATETIME(6) NOT NULL,
 PRIMARY KEY (UserId,ContentId),
 CONSTRAINT chk_member_progress_score CHECK (LastScore BETWEEN 0 AND 100),
 CONSTRAINT fk_member_progress_user FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS MemberDailyWords (
 UserId CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 Day DATE NOT NULL, Word VARCHAR(80) NOT NULL, CreatedAt DATETIME(6) NOT NULL,
 PRIMARY KEY (UserId,Day,Word),
 CONSTRAINT fk_member_words_user FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS MemberDailyReminder (
 DeviceId CHAR(64) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
 UserId CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 Revision CHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
 Endpoint TEXT NOT NULL, P256Dh VARCHAR(100) NOT NULL, AuthKey VARCHAR(30) NOT NULL,
 `LocalTime` CHAR(5) NOT NULL, Zone VARCHAR(128) NOT NULL, DueUtc DATETIME NOT NULL,
 INDEX ix_member_reminder_due (DueUtc), INDEX ix_member_reminder_user (UserId),
 CONSTRAINT fk_member_reminder_user FOREIGN KEY (UserId) REFERENCES AppUser(Id) ON DELETE CASCADE
) ENGINE=InnoDB CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
