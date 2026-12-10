import type { AuthRepository } from "../domain/repositories/contracts";
import type { AuthUser } from "../domain/entities/cityQuestEntities";

export class RegisterUserUseCase {
  constructor(private readonly authRepo: AuthRepository) {}

  async execute(
    username: string,
    password: string,
    email?: string,
  ): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
    await this.authRepo.ensureInitialized();
    return this.authRepo.registerUser(username, password, email);
  }
}

export class LoginUserUseCase {
  constructor(private readonly authRepo: AuthRepository) {}

  async execute(
    usernameOrEmail: string,
    password: string,
  ): Promise<{ ok: boolean; user?: AuthUser; error?: string }> {
    await this.authRepo.ensureInitialized();
    return this.authRepo.loginUser(usernameOrEmail, password);
  }
}
