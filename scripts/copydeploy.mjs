/* Copy Deployment Scripts Into Build Output After Nuxt Build. */
import { access, chmod, copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const projectDirectory = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const deployDirectory = path.join(projectDirectory, 'deploy');
const outputDirectory = path.join(projectDirectory, '.output');
const deploymentFiles = ['install.sh', 'install.cmd', 'start.sh', 'start.cmd', 'applymigration.cjs'];
for (const deploymentFile of deploymentFiles) {
  const sourcePath = path.join(deployDirectory, deploymentFile);
  const targetPath = path.join(outputDirectory, deploymentFile);
  try {
    await access(sourcePath);
  } catch {
    console.error('Deployment file not found: ' + sourcePath);
    process.exit(1);
  }
  await copyFile(sourcePath, targetPath);
  if (deploymentFile.endsWith('.sh')) {
    await chmod(targetPath, 0o755);
  }
  console.log('Copied ' + deploymentFile + ' to .output/');
}
