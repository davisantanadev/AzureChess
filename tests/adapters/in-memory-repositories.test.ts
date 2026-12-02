import { runRepositoryContract } from '../contracts/repository-contract';
import { createInMemoryRepositories } from '@/adapters/db-memory/in-memory-gamification-repository';

runRepositoryContract('in-memory', async () => createInMemoryRepositories());
